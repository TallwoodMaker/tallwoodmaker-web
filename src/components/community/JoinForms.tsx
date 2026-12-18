"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  sendCommunityMagicLink,
  startCommunityCheckout,
  type MagicLinkState,
} from "@/lib/community/actions";

const initial: MagicLinkState = { status: "idle" };

/** Step 1 of joining (and the members' sign-in): a link by e-mail. */
export function SignInForm({ label }: { label: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const [state, action, pending] = useActionState(sendCommunityMagicLink, initial);

  if (state.status === "sent") {
    return (
      <p role="status" className="border-l-4 border-brand pl-4 text-[18px] font-bold">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <div className="flex flex-wrap gap-2.5">
        <label htmlFor="community-email" className="sr-only">
          {t("leadForm.emailLabel")}
        </label>
        <input
          id="community-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder={t("leadForm.placeholder")}
          className="h-[52px] min-w-0 flex-[1_1_240px] border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted"
        />
        <button type="submit" disabled={pending} className="btn btn-primary h-[52px]">
          {pending ? t("subscribe.magicLink.sending") : label}
        </button>
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-[15px] font-bold">
          {state.message}
        </p>
      )}
    </form>
  );
}

/** Step 2: the consent Terms 5.4 asks for, then Stripe Checkout. */
export function CheckoutForm({ label }: { label: string }) {
  const t = useTranslations("community.join");
  const locale = useLocale();
  return (
    <form action={startCommunityCheckout} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] leading-[1.5]">
        <input
          type="checkbox"
          name="immediateAccessConsent"
          value="true"
          required
          className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-ink"
        />
        <span>
          {t.rich("consent", {
            terms: (chunks) => (
              <Link href="/terms" className="font-bold link-action">
                {chunks}
              </Link>
            ),
            rules: (chunks) => (
              <Link href="/community/rules" className="font-bold link-action">
                {chunks}
              </Link>
            ),
          })}
        </span>
      </label>
      <button type="submit" className="btn btn-yellow h-[56px] w-full text-[16px]">
        {label}
      </button>
    </form>
  );
}
