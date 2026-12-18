import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY } from "@/config/community";
import { ensureProfile, type Membership } from "./access";
import { sendCommunityWelcomeEmail } from "./email";

const LIVE = (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_live_");
const MODE = LIVE ? "live" : "test";

export const COMMUNITY_PRICE_IDS = {
  founding: COMMUNITY.stripe.founding[MODE],
  standard: COMMUNITY.stripe.standard[MODE],
};

/** Every community price id of both modes (for telling events apart). */
const ALL_FOUNDING = new Set<string>(
  [COMMUNITY.stripe.founding.test, COMMUNITY.stripe.founding.live].filter(
    (id): id is string => !!id
  )
);

/** How long a founding seat is kept for someone who is in the checkout. */
const HOLD_MINUTES = 35;

/** Subscription states in which Stripe still has a running subscription. */
const LIVE_STATUSES = new Set(["active", "trialing", "past_due", "unpaid", "incomplete"]);

/**
 * Founding seats still free: 100 minus every seat ever taken (a seat
 * stays taken when its member leaves or deletes the account), minus the
 * seats held by people who are in the checkout right now (someone else's,
 * when `forUserId` is given). Test-mode checkouts have their own count.
 */
export async function foundingSeatsLeft(forUserId?: string): Promise<number> {
  const admin = createAdminClient();
  const [taken, holds] = await Promise.all([
    admin
      .from("community_founding_seats")
      .select("id", { count: "exact", head: true })
      .eq("livemode", LIVE),
    (() => {
      let query = admin
        .from("community_founding_holds")
        .select("user_id", { count: "exact", head: true })
        .eq("livemode", LIVE)
        .gt("expires_at", new Date().toISOString());
      if (forUserId) query = query.neq("user_id", forUserId);
      return query;
    })(),
  ]);
  if (taken.error) throw taken.error;
  if (holds.error) throw holds.error;
  return Math.max(
    0,
    COMMUNITY.foundingSeats - (taken.count ?? 0) - (holds.count ?? 0)
  );
}

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; reason: "unavailable" | "error" };

/**
 * Stripe Checkout for a monthly membership. The price is the founding one
 * while a seat is free: the seat is held for this person BEFORE Stripe is
 * asked, in one database call that lets one buyer through at a time, so
 * seat number 100 can't go to two people. Someone who had a founding seat
 * and left pays the regular price when they come back ("for as long as
 * you stay").
 */
export async function createCommunityCheckout(args: {
  userId: string;
  email: string;
  locale: string;
  origin: string;
  /** "" for English, "/de" etc. for the other languages. */
  prefix: string;
}): Promise<CheckoutResult> {
  if (!COMMUNITY_PRICE_IDS.founding || !COMMUNITY_PRICE_IDS.standard) {
    return { ok: false, reason: "unavailable" };
  }
  const admin = createAdminClient();
  let founding = false;
  const releaseHold = () =>
    admin.from("community_founding_holds").delete().eq("user_id", args.userId);
  try {
    const { data: existing } = await admin
      .from("community_memberships")
      .select("stripe_customer_id, stripe_subscription_id, subscription_status")
      .eq("user_id", args.userId)
      .maybeSingle<
        Pick<
          Membership,
          "stripe_customer_id" | "stripe_subscription_id" | "subscription_status"
        >
      >();
    // A subscription that is still alive at Stripe (paid, or waiting for a
    // failed payment to be fixed) must not get a second one beside it.
    if (
      existing?.stripe_subscription_id &&
      LIVE_STATUSES.has(existing.subscription_status ?? "")
    ) {
      return { ok: false, reason: "unavailable" };
    }
    const { data: claimed, error: claimError } = await admin.rpc(
      "community_claim_founding_hold",
      {
        p_user: args.userId,
        p_minutes: HOLD_MINUTES,
        p_livemode: LIVE,
        p_total: COMMUNITY.foundingSeats,
      }
    );
    if (claimError) throw claimError;
    founding = claimed === true;

    const expiresAt = Math.floor(Date.now() / 1000) + 31 * 60;
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price: founding
            ? COMMUNITY_PRICE_IDS.founding
            : COMMUNITY_PRICE_IDS.standard,
          quantity: 1,
        },
      ],
      customer: existing?.stripe_customer_id ?? undefined,
      customer_email: existing?.stripe_customer_id ? undefined : args.email,
      client_reference_id: args.userId,
      expires_at: expiresAt,
      success_url: `${args.origin}${args.prefix}/community/join?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${args.origin}${args.prefix}/community/join`,
      metadata: {
        kind: "community",
        supabase_user_id: args.userId,
        email: args.email,
        locale: args.locale,
        // Terms 5.4: express request for immediate access, ticked on the page.
        immediate_access_consent_at: new Date().toISOString(),
      },
      subscription_data: {
        metadata: {
          kind: "community",
          supabase_user_id: args.userId,
          email: args.email,
          locale: args.locale,
        },
      },
    });
    if (!session.url) {
      if (founding) await releaseHold();
      return { ok: false, reason: "error" };
    }
    return { ok: true, url: session.url };
  } catch (error) {
    console.error("Community checkout failed:", error);
    if (founding) await releaseHold();
    return { ok: false, reason: "error" };
  }
}

/** Is this subscription a community membership (and not Premium)? */
export function isCommunitySubscription(sub: Stripe.Subscription): boolean {
  return sub.metadata?.kind === "community";
}

function periodEnd(sub: Stripe.Subscription): string | null {
  const seconds = sub.items.data[0]?.current_period_end;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

/**
 * Writes what Stripe says about a subscription into community_memberships.
 * Called from the webhook (created / updated / deleted) and from the page
 * the checkout returns to, so access starts even if the webhook is late.
 * Safe to run any number of times.
 */
export async function syncCommunitySubscription(
  sub: Stripe.Subscription
): Promise<void> {
  const userId = sub.metadata?.supabase_user_id;
  if (!userId) {
    console.error(`Community subscription ${sub.id} has no supabase_user_id`);
    return;
  }
  const admin = createAdminClient();
  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const { data: existing } = await admin
    .from("community_memberships")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<Membership>();

  // An older subscription of the same person (they left and came back)
  // must not overwrite the current one when its late events arrive.
  if (
    existing?.stripe_subscription_id &&
    existing.stripe_subscription_id !== sub.id &&
    !["active", "trialing"].includes(sub.status)
  ) {
    return;
  }

  const priceId = sub.items.data[0]?.price.id;
  const paid = sub.status === "active" || sub.status === "trialing";
  // Nothing to record for someone we don't know whose subscription isn't
  // running (e.g. the last event after they deleted their account).
  if (!existing && !paid) return;
  // "Founding" here = what this subscription costs. The seat itself is
  // recorded below and never comes back.
  const founding = !!priceId && ALL_FOUNDING.has(priceId);
  const locale = sub.metadata?.locale ?? "en";

  const { error } = await admin.from("community_memberships").upsert(
    {
      user_id: userId,
      email: existing?.email ?? sub.metadata?.email ?? "",
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      subscription_status: sub.status,
      current_period_end: periodEnd(sub),
      // The portal sets one or the other, depending on the API version.
      cancel_at_period_end: sub.cancel_at_period_end || !!sub.cancel_at,
      founding,
    },
    { onConflict: "user_id" }
  );
  if (error) {
    // 23503: the account was deleted in the meantime. Nothing to keep.
    if (error.code === "23503") return;
    throw error;
  }

  if (!paid) return;
  if (founding) {
    const { error: seatError } = await admin
      .from("community_founding_seats")
      .upsert(
        { user_id: userId, livemode: sub.livemode },
        { onConflict: "user_id", ignoreDuplicates: true }
      );
    if (seatError) throw seatError;
  }
  await ensureProfile(userId, { locale });
  await admin.from("community_founding_holds").delete().eq("user_id", userId);

  // Welcome e-mail once per member: the update only matches the first time.
  const { data: first } = await admin
    .from("community_memberships")
    .update({ welcome_sent_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("welcome_sent_at", null)
    .select("email")
    .maybeSingle<{ email: string }>();
  if (first?.email) {
    const sent = await sendCommunityWelcomeEmail(first.email, locale, founding);
    if (!sent) {
      await admin
        .from("community_memberships")
        .update({ welcome_sent_at: null })
        .eq("user_id", userId);
    }
  }
}

/** After the checkout: read the session from Stripe and sync right away. */
export async function syncCommunityCheckoutSession(
  sessionId: string,
  userId: string
): Promise<boolean> {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });
    if (
      session.metadata?.kind !== "community" ||
      session.metadata?.supabase_user_id !== userId ||
      !session.subscription ||
      typeof session.subscription === "string"
    ) {
      return false;
    }
    await syncCommunitySubscription(session.subscription);
    return true;
  } catch (error) {
    console.error("Community checkout sync failed:", error);
    return false;
  }
}

/** Link to Stripe's customer portal ("Manage membership"). */
export async function communityPortalUrl(
  customerId: string,
  returnUrl: string
): Promise<string | null> {
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session.url;
  } catch (error) {
    console.error("Community portal session failed:", error);
    return null;
  }
}

/** Ends the subscription now (used when a member deletes their account). */
export async function cancelCommunitySubscription(
  subscriptionId: string
): Promise<void> {
  try {
    await stripe.subscriptions.cancel(subscriptionId);
  } catch (error) {
    // Already cancelled is fine; anything else is logged and the caller
    // decides.
    const code = (error as { code?: string }).code;
    if (code !== "resource_missing") throw error;
  }
}
