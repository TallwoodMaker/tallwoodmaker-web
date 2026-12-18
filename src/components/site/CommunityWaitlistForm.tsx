"use client";

import { startTransition, useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  joinCommunityWaitlist,
  type CommunityWaitlistState,
} from "@/lib/communityWaitlist";

const initialState: CommunityWaitlistState = { status: "idle" };

/**
 * Waitlist form on /community: email, the same optional (unticked)
 * newsletter checkbox and honeypot as the starter list form, and a link to
 * the privacy policy. On success the form is replaced by a confirmation.
 */
export default function CommunityWaitlistForm() {
  const t = useTranslations("community");
  const tl = useTranslations("leadForm");
  const tw = useTranslations("waitlistForm");
  const locale = useLocale();
  const id = useId();
  const [state, formAction, pending] = useActionState(
    joinCommunityWaitlist,
    initialState
  );

  if (state.status === "success") {
    return (
      <p role="status" className="border-l-4 border-brand pl-4 text-[18px] font-bold">
        {t("success")}
      </p>
    );
  }

  const errorId = `${id}-error`;
  const hasError = state.status === "invalid" || state.status === "error";

  return (
    <div className="w-full">
      {/* Submitted via onSubmit, not action={...}: React resets a form after
          an action, which would wipe the email on an error. */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startTransition(() => formAction(formData));
        }}
        className="flex flex-col gap-3"
        noValidate
      >
        <input type="hidden" name="locale" value={locale} />
        {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label htmlFor={`${id}-company`}>{tl("honeypot")}</label>
          <input
            id={`${id}-company`}
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <label htmlFor={`${id}-email`} className="sr-only">
            {tl("emailLabel")}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder={tl("placeholder")}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? errorId : undefined}
            className="h-[52px] min-w-0 flex-[1_1_240px] border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted"
          />
          <button
            type="submit"
            disabled={pending}
            className="btn btn-primary h-[52px] disabled:cursor-default disabled:opacity-70"
          >
            {pending ? tl("sending") : t("submit")}
          </button>
        </div>
        {/* Optional newsletter consent: unticked by default, never required. */}
        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-[14px] leading-[1.45]">
          <input
            type="checkbox"
            name="marketingConsent"
            className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-ink"
          />
          <span>{tl("consent")}</span>
        </label>
        <p className="text-[14px] leading-[1.45]">
          {tw.rich("privacy", {
            link: (chunks) => (
              <Link href="/privacy" className="font-bold link-action">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </form>
      {hasError && (
        <p id={errorId} role="alert" className="mt-2.5 text-[15px] font-bold">
          {state.status === "invalid" ? tl("invalidEmail") : tl("error")}
        </p>
      )}
    </div>
  );
}
