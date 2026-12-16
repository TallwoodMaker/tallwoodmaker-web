import "server-only";
import type Stripe from "stripe";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPresaleEmail } from "@/lib/email/presaleEmail";
import { sessionProductIds } from "@/lib/toolkitOrder";

/** True for a paid checkout session of the founding member pre-sale. */
export function isPaidPresaleOrder(session: Stripe.Checkout.Session): boolean {
  return (
    session.payment_status === "paid" &&
    sessionProductIds(session).includes(AI_PRESALE.productId)
  );
}

/**
 * Handles a paid founding member order, once: emails the confirmation and
 * marks the buyer in `leads` (ai_presale, ai_presale_at, ai_presale_session
 * on every row of their email; a buyer who isn't there yet gets a row with
 * source 'ai-presale'). Those rows are what /ai counts as places taken.
 *
 * Called by the Stripe webhook and by /ai/welcome, whichever comes first;
 * the other call finds leads.ai_presale_session and does nothing. Returns
 * false for anything that isn't a paid pre-sale order. Throws when a step
 * fails, so the webhook is retried by Stripe.
 */
export async function fulfillPresaleOrder(
  session: Stripe.Checkout.Session
): Promise<boolean> {
  if (!isPaidPresaleOrder(session)) return false;
  const email = (session.customer_details?.email ?? session.customer_email ?? "")
    .trim()
    .toLowerCase();
  if (!email) throw new Error(`AI pre-sale order ${session.id} has no email`);

  const supabase = createAdminClient();
  const { data: done, error: doneError } = await supabase
    .from("leads")
    .select("id")
    .eq("ai_presale_session", session.id)
    .limit(1);
  if (doneError) throw doneError;
  if (done.length) return true;

  const rawLocale = session.metadata?.locale ?? "";
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  // Email before the database: if it fails, nothing is marked as done and
  // the next call tries again. Resend drops a repeat of the same order.
  const sent = await sendPresaleEmail({ email, sessionId: session.id, locale });
  if (!sent) throw new Error(`AI pre-sale email not sent for ${session.id}`);

  const fields = {
    ai_presale: true,
    ai_presale_at: new Date(session.created * 1000).toISOString(),
    ai_presale_session: session.id,
  };
  const { data: updated, error: updateError } = await supabase
    .from("leads")
    .update(fields)
    .eq("email", email)
    .select("id");
  if (updateError) throw updateError;
  if (!updated.length) {
    const { error: insertError } = await supabase.from("leads").insert({
      email,
      source: AI_PRESALE.leadSource,
      path: "ai",
      locale,
      ...fields,
    });
    if (insertError) {
      // 23505: a parallel call just created the row; mark that one.
      if (insertError.code !== "23505") throw insertError;
      const { error: retryError } = await supabase
        .from("leads")
        .update(fields)
        .eq("email", email);
      if (retryError) throw retryError;
    }
  }

  return true;
}
