"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { trackPixel } from "@/lib/metaPixel";
import {
  createToolkitCheckoutSession,
  type ToolkitCheckoutState,
} from "@/lib/toolkitCheckout";

const initialState: ToolkitCheckoutState = { status: "idle" };

/**
 * Buy button of the AI toolkit on /ai/thanks: the same immediate-delivery
 * consent as the cart and a button that goes to Stripe Checkout, with the
 * email of the lead behind `token` prefilled there.
 */
export default function ToolkitOfferForm({
  token,
  priceEur,
  label,
}: {
  token?: string;
  priceEur: number;
  /** Button text, e.g. "Get the toolkit for €19". */
  label: string;
}) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState(
    createToolkitCheckoutSession,
    initialState
  );

  return (
    <form
      action={(formData) => {
        trackPixel("InitiateCheckout", {
          value: priceEur,
          currency: "EUR",
          content_name: "ai-toolkit",
        });
        formAction(formData);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="locale" value={locale} />
      {token && <input type="hidden" name="token" value={token} />}
      <label className="flex items-start gap-2 text-[12px] leading-[1.5] text-ink-muted">
        <input
          type="checkbox"
          name="withdrawalConsent"
          value="true"
          required
          className="mt-0.5"
        />
        <span>
          {t.rich("consent", {
            terms: (chunks) => (
              <Link href="/terms" target="_blank" className="underline">
                {chunks}
              </Link>
            ),
          })}
        </span>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-[52px] cursor-pointer self-start rounded-[10px] bg-ink px-7 text-[16px] font-semibold text-cream disabled:cursor-default disabled:opacity-70"
      >
        {pending ? t("redirecting") : label}
      </button>
      {state.status === "error" && (
        <p role="alert" className="text-[14px] font-medium text-link">
          {state.message}
        </p>
      )}
    </form>
  );
}
