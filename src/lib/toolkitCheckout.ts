"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { AI_TOOLKIT } from "@/config/aiToolkit";
import { LAUNCH_WAITLISTS } from "@/config/launchWaitlists";
import { stripe } from "@/lib/stripe";
import { getShopProduct } from "@/lib/shopProducts";
import { toolkitPriceId } from "@/lib/toolkitOrder";
import { createAdminClient } from "@/lib/supabase/admin";

// Same shape as the leads.offer_token default (64 hex chars).
const TOKEN_RE = /^[a-f0-9]{32,128}$/;

async function getOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export type ToolkitCheckoutState = {
  status: "idle" | "error";
  message?: string;
};

/**
 * Checkout for the AI toolkit on /ai/thanks: one-time payment in Stripe
 * Checkout, downloads on /shop/success. The lead behind the page's token is
 * looked up here on the server, so its email is prefilled without ever
 * being in the URL. No promotion codes. The order itself (credit code,
 * confirmation email) is handled in src/lib/toolkitOrder.ts.
 */
export async function createToolkitCheckoutSession(
  _prevState: ToolkitCheckoutState,
  formData: FormData
): Promise<ToolkitCheckoutState> {
  const rawLocale = String(formData.get("locale") ?? "");
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "cart" });

  const product = getShopProduct(AI_TOOLKIT.productId);
  const price = product?.available ? toolkitPriceId(product) : null;
  if (!product || !price) {
    return { status: "error", message: t("errorEmpty") };
  }

  // Digital content is delivered instantly, which under EU consumer law
  // needs the buyer's express consent and acknowledgment that the right of
  // withdrawal is lost (Terms, Section 4). Re-checked here because a server
  // action can be called directly, bypassing the form's `required`.
  if (formData.get("withdrawalConsent") !== "true") {
    return { status: "error", message: t("errorConsent") };
  }

  const token = String(formData.get("token") ?? "");
  let lead: { email: string; source: string } | null = null;
  if (TOKEN_RE.test(token)) {
    const { data } = await createAdminClient()
      .from("leads")
      .select("email, source")
      .eq("offer_token", token)
      .maybeSingle();
    lead = data;
  }

  const origin = await getOrigin();
  const thanks = getPathname({ locale, href: "/ai/thanks" });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price, quantity: 1 }],
    success_url: `${origin}${getPathname({ locale, href: "/shop/success" })}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${thanks}${lead ? `?l=${token}` : ""}`,
    customer_email: lead?.email,
    metadata: {
      product_ids: JSON.stringify([product.id]),
      // Where the buyer came from; the page is only linked from /ai.
      lead_source: lead?.source ?? LAUNCH_WAITLISTS.ai.source,
      // Language of the confirmation email.
      locale,
      // The buyer ticked the immediate-delivery consent at this moment.
      withdrawal_consent_at: new Date().toISOString(),
    },
    // Checkout UI in the visitor's language; every site locale is a
    // supported Stripe Checkout locale.
    locale,
  });

  if (!session.url) {
    return { status: "error", message: t("errorNoUrl") };
  }

  redirect(session.url);
}
