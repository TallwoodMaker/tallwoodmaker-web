import "server-only";
import { createHash } from "node:crypto";
import type Stripe from "stripe";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";
import { AI_TOOLKIT, toolkitCreditExpiry } from "@/config/aiToolkit";
import { stripe } from "@/lib/stripe";
import { stripeMode } from "@/lib/offers";
import type { ShopProduct } from "@/lib/shopProducts";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendToolkitEmail } from "@/lib/email/toolkitEmail";

/** The toolkit's Stripe Price in the mode of the configured key. */
export function toolkitPriceId(product: ShopProduct): string | null {
  return stripeMode() === "test"
    ? (product.stripePriceIdTest ?? null)
    : product.stripePriceId;
}

/** Product ids of a shop checkout session (metadata.product_ids). */
export function sessionProductIds(session: Stripe.Checkout.Session): string[] {
  try {
    const parsed: unknown = JSON.parse(session.metadata?.product_ids ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

// No 0/O/1/I, so the code survives being read off a screen.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * The credit code of one purchase, e.g. AI19-K7QM2XPD. Derived from the
 * checkout session id, so handling the same order twice asks Stripe for the
 * same code instead of creating a second one.
 */
function creditCode(sessionId: string): string {
  const hash = createHash("sha256").update(sessionId).digest();
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[hash[i] % 32];
  return `AI19-${code}`;
}

/** Finds the promotion code of this order in Stripe, or creates it. */
async function ensureCreditCode(
  session: Stripe.Checkout.Session,
  email: string
): Promise<string | null> {
  const coupon = AI_TOOLKIT.creditCoupon[stripeMode()];
  if (!coupon) return null;

  const code = creditCode(session.id);
  const exists = async () =>
    (await stripe.promotionCodes.list({ code, limit: 1 })).data.length > 0;
  if (await exists()) return code;

  try {
    await stripe.promotionCodes.create(
      {
        promotion: { type: "coupon", coupon },
        code,
        max_redemptions: 1,
        expires_at: Math.floor(toolkitCreditExpiry().getTime() / 1000),
        metadata: { checkout_session: session.id, email },
      },
      { idempotencyKey: `toolkit-credit-${session.id}` }
    );
  } catch (error) {
    // The webhook and the order page can get here at the same moment; the
    // slower one finds the code the faster one just created.
    if (!(await exists())) throw error;
  }
  return code;
}

export type ToolkitOrder = { code: string | null };

/**
 * Handles a paid AI toolkit order, once: creates the buyer's single-use
 * credit code in Stripe, emails the confirmation with the download links
 * and the code, and stores the code with the buyer in `leads` (a buyer who
 * isn't there yet gets a row with source 'ai-toolkit').
 *
 * Called by the Stripe webhook and by /shop/success, whichever comes first;
 * the other call finds leads.ai_toolkit_session_id and only returns the
 * code. Returns null for anything that isn't a paid toolkit order. Throws
 * when a step fails, so the webhook is retried by Stripe.
 */
export async function fulfillToolkitOrder(
  session: Stripe.Checkout.Session
): Promise<ToolkitOrder | null> {
  if (
    session.payment_status !== "paid" ||
    !sessionProductIds(session).includes(AI_TOOLKIT.productId)
  ) {
    return null;
  }
  const email = (session.customer_details?.email ?? session.customer_email ?? "")
    .trim()
    .toLowerCase();
  if (!email) return null;

  const supabase = createAdminClient();
  const { data: done, error: doneError } = await supabase
    .from("leads")
    .select("ai_toolkit_promo_code")
    .eq("ai_toolkit_session_id", session.id)
    .limit(1);
  if (doneError) throw doneError;
  if (done.length) return { code: done[0].ai_toolkit_promo_code };

  const rawLocale = session.metadata?.locale ?? "";
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  const code = await ensureCreditCode(session, email);

  // Email before the database: if it fails, nothing is marked as done and
  // the next call tries again. Resend drops a repeat of the same order.
  const sent = await sendToolkitEmail({
    email,
    sessionId: session.id,
    code,
    locale,
  });
  if (!sent) throw new Error(`Toolkit email not sent for ${session.id}`);

  const fields = {
    ai_toolkit_purchased_at: new Date(session.created * 1000).toISOString(),
    ai_toolkit_promo_code: code,
    ai_toolkit_session_id: session.id,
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
      source: AI_TOOLKIT.leadSource,
      path: "ai",
      locale,
      ...fields,
    });
    // 23505: a parallel call just created the row.
    if (insertError && insertError.code !== "23505") throw insertError;
  }

  return { code };
}
