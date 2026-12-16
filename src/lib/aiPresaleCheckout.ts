"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import { getAiPresale } from "@/lib/aiPresale";
import { stripe } from "@/lib/stripe";

async function getOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export type PresaleCheckoutState = {
  status: "idle" | "error";
  message?: string;
};

// Stripe Checkout Sessions live between 30 minutes and 24 hours.
const MIN_SESSION_MS = 31 * 60 * 1000;
const MAX_SESSION_MS = 24 * 60 * 60 * 1000;

/**
 * Checkout for the founding member pre-sale on /ai: one-time payment in
 * Stripe Checkout, then /ai/welcome.
 *
 * The pre-sale is checked again here, with the same function the page uses,
 * because a server action can be called directly: no payment is started
 * when it is off, over or sold out. Promotion codes are allowed, so the
 * AI19-… credit codes of AI Toolkit buyers work.
 *
 * No "I lose my right of withdrawal" consent here, unlike the shop: nothing
 * is delivered at the time of payment, and the guarantee on the page
 * applies (Terms, Section 6).
 */
export async function createPresaleCheckoutSession(
  _prevState: PresaleCheckoutState,
  formData: FormData
): Promise<PresaleCheckoutState> {
  const rawLocale = String(formData.get("locale") ?? "");
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "ai.presale" });
  const tc = await getTranslations({ locale, namespace: "cart" });

  const now = new Date();
  const presale = await getAiPresale(now);
  if (!presale.active) {
    return { status: "error", message: t("unavailable") };
  }

  const origin = await getOrigin();
  const page = getPathname({ locale, href: "/ai" });

  // A checkout opened just before the end can't be paid long after it: the
  // session expires at the end of the pre-sale (Stripe's minimum is 30
  // minutes from now).
  const endsAt = new Date(AI_PRESALE.endsAt).getTime();
  const expiresAt = Math.min(
    Math.max(endsAt, now.getTime() + MIN_SESSION_MS),
    now.getTime() + MAX_SESSION_MS
  );

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: presale.priceId, quantity: 1 }],
    allow_promotion_codes: true,
    expires_at: Math.floor(expiresAt / 1000),
    success_url: `${origin}${getPathname({ locale, href: "/ai/welcome" })}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${page}#offer`,
    metadata: {
      product_ids: JSON.stringify([AI_PRESALE.productId]),
      lead_source: AI_PRESALE.leadSource,
      // Language of the confirmation email.
      locale,
    },
    // Checkout UI in the visitor's language; every site locale is a
    // supported Stripe Checkout locale.
    locale,
  });

  if (!session.url) {
    return { status: "error", message: tc("errorNoUrl") };
  }

  redirect(session.url);
}
