import "server-only";
import { connection } from "next/server";
import { AI_PRESALE } from "@/config/aiPresale";
import { stripeMode } from "@/lib/offers";
import { createAdminClient } from "@/lib/supabase/admin";

/** Why the pre-sale is off; the first condition that fails. */
export type AiPresaleOffReason =
  | "disabled"
  | "no-video"
  | "ended"
  | "no-price"
  | "sold-out"
  | "count-failed";

export type AiPresale =
  | {
      active: true;
      /** Stripe Price in the mode of the configured key. */
      priceId: string;
      videoYoutubeId: string;
      /** Paid founding orders so far. */
      sold: number;
      /** Places left, at least 1. */
      left: number;
    }
  | { active: false; reason: AiPresaleOffReason };

/**
 * Paid founding orders: distinct checkout sessions marked in `leads` by the
 * Stripe webhook (leads.ai_presale and ai_presale_session; one buyer can
 * have several rows). Throws when the query fails.
 */
export async function countAiPresaleOrders(): Promise<number> {
  const { data, error } = await createAdminClient()
    .from("leads")
    .select("ai_presale_session")
    .eq("ai_presale", true)
    .not("ai_presale_session", "is", null);
  if (error) throw error;
  return new Set(data.map((row) => row.ai_presale_session)).size;
}

/**
 * The state of the founding member pre-sale right now. It is active only
 * when all of this holds: it is enabled, the video is set, the end hasn't
 * passed, the price exists in the current Stripe mode and fewer orders than
 * places are paid. /ai and the checkout action both go through here, so a
 * payment can't be started for an offer the page wouldn't show.
 *
 * Fails closed: if the orders can't be counted, the pre-sale is off.
 */
export async function getAiPresale(now: Date = new Date()): Promise<AiPresale> {
  if (!AI_PRESALE.enabled) return { active: false, reason: "disabled" };

  const videoYoutubeId = AI_PRESALE.videoYoutubeId;
  if (!videoYoutubeId) return { active: false, reason: "no-video" };

  // An unreadable date compares as NaN, which also ends the pre-sale.
  if (!(now.getTime() < new Date(AI_PRESALE.endsAt).getTime())) {
    return { active: false, reason: "ended" };
  }

  const priceId = AI_PRESALE.stripePriceId[stripeMode()];
  if (!priceId) return { active: false, reason: "no-price" };

  let sold: number;
  try {
    sold = await countAiPresaleOrders();
  } catch (error) {
    console.error("AI pre-sale: counting orders failed", error);
    return { active: false, reason: "count-failed" };
  }
  if (sold >= AI_PRESALE.seats) return { active: false, reason: "sold-out" };

  return {
    active: true,
    priceId,
    videoYoutubeId,
    sold,
    left: AI_PRESALE.seats - sold,
  };
}

/**
 * The pre-sale state for a page that only mentions the offer (homepage,
 * /shop, /ai). With the pre-sale switched off in the config the page stays
 * static and the database isn't asked. Switched on, the page is rendered
 * per request, because the offer must disappear the moment it ends or
 * sells out.
 */
export async function getAiPresaleForPage(): Promise<AiPresale> {
  if (!AI_PRESALE.enabled) return { active: false, reason: "disabled" };
  await connection();
  return getAiPresale();
}

/** What /admin/leads shows about the pre-sale. */
export type AiPresaleAdminStats = {
  /** Paid founding orders (distinct checkout sessions). */
  orders: number;
  /** Places left, never below 0. */
  left: number;
  /** People (emails) who bought. */
  buyers: number;
  /** Buyers who were on the AI waitlist before they paid. */
  buyersFromWaitlist: number;
  /**
   * What was actually paid, in cents per currency: after discount codes,
   * minus refunds. Null when Stripe couldn't be asked (e.g. the orders were
   * paid in the other Stripe mode than the configured key).
   */
  revenue: Record<string, number> | null;
};

type AdminLead = {
  email: string;
  source: string;
  created_at: string;
  ai_waitlist: boolean;
  ai_waitlist_at: string | null;
  ai_presale: boolean;
  ai_presale_at: string | null;
  ai_presale_session: string | null;
};

/**
 * Pre-sale numbers for /admin/leads, from the `leads` rows the page already
 * has, plus the paid amounts from Stripe (one request per order, at most
 * `seats` of them).
 *
 * "From the waitlist" = the person joined the AI waitlist before paying:
 * the waitlist flag with a date before the order, or a row created by the
 * waitlist form before the order. Unsubscribing clears the flag, so a buyer
 * who was already in `leads`, joined, and unsubscribed isn't counted.
 */
export async function getAiPresaleAdminStats(
  leads: AdminLead[]
): Promise<AiPresaleAdminStats> {
  const paid = leads.filter((l) => l.ai_presale && l.ai_presale_session);
  const sessions = [...new Set(paid.map((l) => l.ai_presale_session!))];
  const paidAt = new Map<string, number>();
  for (const lead of paid) {
    const at = lead.ai_presale_at ? Date.parse(lead.ai_presale_at) : Infinity;
    paidAt.set(lead.email, Math.min(paidAt.get(lead.email) ?? Infinity, at));
  }

  const fromWaitlist = new Set<string>();
  for (const lead of leads) {
    const bought = paidAt.get(lead.email);
    if (bought === undefined) continue;
    const joined =
      lead.ai_waitlist && lead.ai_waitlist_at
        ? Date.parse(lead.ai_waitlist_at)
        : lead.source === "ai-waitlist"
          ? Date.parse(lead.created_at)
          : NaN;
    if (joined < bought) fromWaitlist.add(lead.email);
  }

  let revenue: Record<string, number> | null = {};
  try {
    // Imported here so the public /ai page doesn't load the Stripe client.
    const { stripe } = await import("@/lib/stripe");
    for (let i = 0; i < sessions.length; i += 10) {
      const batch = await Promise.all(
        sessions.slice(i, i + 10).map((id) =>
          stripe.checkout.sessions.retrieve(id, {
            expand: ["payment_intent.latest_charge"],
          })
        )
      );
      for (const session of batch) {
        if (session.payment_status !== "paid" || !session.currency) continue;
        const intent = session.payment_intent;
        const charge =
          intent && typeof intent !== "string" ? intent.latest_charge : null;
        const refunded =
          charge && typeof charge !== "string" ? charge.amount_refunded : 0;
        revenue[session.currency] =
          (revenue[session.currency] ?? 0) +
          (session.amount_total ?? 0) -
          refunded;
      }
    }
  } catch (error) {
    console.error("AI pre-sale: loading revenue from Stripe failed", error);
    revenue = null;
  }

  return {
    orders: sessions.length,
    left: Math.max(0, AI_PRESALE.seats - sessions.length),
    buyers: paidAt.size,
    buyersFromWaitlist: fromWaitlist.size,
    revenue,
  };
}
