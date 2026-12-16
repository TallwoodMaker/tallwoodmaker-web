import "server-only";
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
