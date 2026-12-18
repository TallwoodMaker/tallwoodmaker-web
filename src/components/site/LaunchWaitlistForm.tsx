"use client";

import { startTransition, useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  joinLaunchWaitlist,
  type LaunchWaitlistState,
} from "@/lib/launchWaitlist";
import type { LaunchWaitlist } from "@/config/launchWaitlists";

const initialState: LaunchWaitlistState = { status: "idle" };

const URL_FIELDS = [
  "ref",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

/**
 * Waitlist form of a course page (/ai): email, the required (unticked)
 * consent to emails about that course, a link to the privacy policy and the
 * same honeypot as the starter list form. On success the server action
 * redirects to the thank-you page. Sits on a yellow band.
 */
export default function LaunchWaitlistForm({
  waitlist,
  courseName,
  submitLabel,
}: {
  waitlist: LaunchWaitlist["key"];
  /** Course name, named in the consent text. */
  courseName: string;
  /** Button text; "Join the waitlist" when left out. */
  submitLabel?: string;
}) {
  const t = useTranslations("waitlistForm");
  const tl = useTranslations("leadForm");
  const locale = useLocale();
  const id = useId();
  const [state, formAction, pending] = useActionState(
    joinLaunchWaitlist,
    initialState
  );

  const errorId = `${id}-error`;
  const emailError = state.status === "invalid";
  const consentError = state.status === "consent";

  return (
    <div className="w-full">
      {/* Submitted via onSubmit, not action={...}: React resets a form after
          an action, which would wipe the email on a "tick the box" error. */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          const params = new URLSearchParams(window.location.search);
          for (const key of URL_FIELDS) {
            const value = params.get(key);
            if (value) formData.set(key, value);
          }
          startTransition(() => formAction(formData));
        }}
        className="flex flex-col gap-3"
        noValidate
      >
        <input type="hidden" name="waitlist" value={waitlist} />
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
            aria-invalid={emailError || undefined}
            aria-describedby={emailError ? errorId : undefined}
            className="h-[52px] min-w-0 flex-[1_1_240px] border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted"
          />
          <button
            type="submit"
            disabled={pending}
            className="h-[52px] cursor-pointer bg-ink px-6 text-[16px] font-bold text-white disabled:cursor-default disabled:opacity-70"
          >
            {pending ? tl("sending") : (submitLabel ?? t("submit"))}
          </button>
        </div>
        {/* Required consent: unticked by default. */}
        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-[14px] leading-[1.45] text-ink">
          <input
            type="checkbox"
            name="consent"
            required
            aria-invalid={consentError || undefined}
            aria-describedby={consentError ? errorId : undefined}
            className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-ink"
          />
          <span>{t("consent", { course: courseName })}</span>
        </label>
        <p className="text-[14px] leading-[1.45] text-ink">
          {t.rich("privacy", {
            link: (chunks) => (
              <Link
                href="/privacy"
                className="font-semibold text-ink underline underline-offset-4 hover:text-ink"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </form>
      {state.status !== "idle" && (
        <p
          id={errorId}
          role="alert"
          className="mt-2.5 text-[15px] font-semibold text-ink"
        >
          {emailError
            ? tl("invalidEmail")
            : consentError
              ? t("consentRequired")
              : tl("error")}
        </p>
      )}
    </div>
  );
}
