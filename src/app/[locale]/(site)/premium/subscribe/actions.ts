"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { stripe, PREMIUM_PRICE_ID } from "@/lib/stripe";
import { getSubscriberByEmail } from "@/lib/subscribers";
import { PREMIUM_ENABLED } from "@/lib/config";

async function getOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export type MagicLinkState = {
  status: "idle" | "sent" | "error";
  message?: string;
};

export async function sendMagicLink(
  _prevState: MagicLinkState,
  formData: FormData
): Promise<MagicLinkState> {
  const t = await getTranslations();
  if (!PREMIUM_ENABLED) {
    return { status: "error", message: t("subscribe.magicLink.error") };
  }
  const email = String(formData.get("email") ?? "").trim();

  if (!email || !email.includes("@")) {
    return { status: "error", message: t("leadForm.invalidEmail") };
  }

  const origin = await getOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/premium/subscribe`,
    },
  });

  if (error) {
    return {
      status: "error",
      message: t("subscribe.magicLink.error"),
    };
  }

  return { status: "sent", message: t("subscribe.magicLink.sent", { email }) };
}

export async function createCheckoutSession(formData: FormData) {
  if (!PREMIUM_ENABLED) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/premium/subscribe");
  }

  // Premium access starts immediately on payment, which under EU consumer
  // law (Terms of Service, Section 5.4) requires the member's express
  // request for immediate access and acknowledgment of the pro-rated loss
  // of their 14-day right of withdrawal. The checkbox on this page is
  // `required` client-side; this re-checks it server-side since a server
  // action can be invoked directly, bypassing HTML validation.
  if (formData.get("immediateAccessConsent") !== "true") {
    redirect("/premium/subscribe?error=consent");
  }

  const origin = await getOrigin();
  const existing = await getSubscriberByEmail(user.email);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: PREMIUM_PRICE_ID, quantity: 1 }],
    customer: existing?.stripe_customer_id ?? undefined,
    customer_email: existing?.stripe_customer_id ? undefined : user.email,
    client_reference_id: user.id,
    success_url: `${origin}/premium`,
    cancel_url: `${origin}/premium/subscribe`,
    metadata: { supabase_user_id: user.id, email: user.email },
    // Lets the launch-offer discount be entered as a promo code at checkout
    // (code itself is configured in the Stripe dashboard, not here).
    allow_promotion_codes: true,
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL.");
  }

  redirect(session.url);
}
