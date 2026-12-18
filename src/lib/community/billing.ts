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

/**
 * Founding seats still free: 100 minus every member who ever took one,
 * minus the seats held by people who are in the checkout right now
 * (someone else's, when `forUserId` is given).
 */
export async function foundingSeatsLeft(forUserId?: string): Promise<number> {
  const admin = createAdminClient();
  const [taken, holds] = await Promise.all([
    admin
      .from("community_memberships")
      .select("user_id", { count: "exact", head: true })
      .eq("founding", true),
    (() => {
      let query = admin
        .from("community_founding_holds")
        .select("user_id", { count: "exact", head: true })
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
 * while a seat is free; the seat is then held for this person until the
 * checkout expires.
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
  try {
    const founding = (await foundingSeatsLeft(args.userId)) > 0;
    const { data: existing } = await admin
      .from("community_memberships")
      .select("stripe_customer_id")
      .eq("user_id", args.userId)
      .maybeSingle<Pick<Membership, "stripe_customer_id">>();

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
    if (!session.url) return { ok: false, reason: "error" };

    if (founding) {
      await admin.from("community_founding_holds").upsert(
        {
          user_id: args.userId,
          expires_at: new Date(
            Date.now() + HOLD_MINUTES * 60 * 1000
          ).toISOString(),
        },
        { onConflict: "user_id" }
      );
    }
    return { ok: true, url: session.url };
  } catch (error) {
    console.error("Community checkout failed:", error);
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
  const founding =
    existing?.founding || (paid && !!priceId && ALL_FOUNDING.has(priceId));
  const locale = sub.metadata?.locale ?? "en";

  const { error } = await admin.from("community_memberships").upsert(
    {
      user_id: userId,
      email: existing?.email ?? sub.metadata?.email ?? "",
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      subscription_status: sub.status,
      current_period_end: periodEnd(sub),
      cancel_at_period_end: sub.cancel_at_period_end,
      founding,
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;

  if (!paid) return;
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
