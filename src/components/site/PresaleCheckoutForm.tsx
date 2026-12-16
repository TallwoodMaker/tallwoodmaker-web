"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { trackPixel } from "@/lib/metaPixel";
import {
  createPresaleCheckoutSession,
  type PresaleCheckoutState,
} from "@/lib/aiPresaleCheckout";

const initialState: PresaleCheckoutState = { status: "idle" };

/**
 * Buy button of the founding member pre-sale on /ai: goes to Stripe
 * Checkout. No immediate-delivery consent, because the course is delivered
 * later (see src/lib/aiPresaleCheckout.ts).
 */
export default function PresaleCheckoutForm({
  priceEur,
  label,
}: {
  priceEur: number;
  /** Button text, e.g. "Become a founding member – €97". */
  label: string;
}) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState(
    createPresaleCheckoutSession,
    initialState
  );

  return (
    <form
      action={(formData) => {
        trackPixel("InitiateCheckout", {
          value: priceEur,
          currency: "EUR",
          content_name: "ai-course-founding",
        });
        formAction(formData);
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="locale" value={locale} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-[56px] cursor-pointer self-start bg-brand px-7 text-[17px] font-semibold text-ink enabled:hover:bg-ink enabled:hover:text-cream disabled:cursor-default disabled:opacity-70"
      >
        {pending ? t("redirecting") : label}
      </button>
      {state.status === "error" && (
        <p role="alert" className="text-[15px] font-semibold text-ink">
          {state.message}
        </p>
      )}
    </form>
  );
}
