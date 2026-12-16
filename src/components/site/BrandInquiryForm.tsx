"use client";

import { startTransition, useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { sendBrandInquiry, type BrandInquiryState } from "@/lib/brandInquiry";

const initialState: BrandInquiryState = { status: "idle" };

const INPUT_CLASS =
  "w-full border-[1.5px] border-ink bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink-muted";

/**
 * Contact form on /for-brands (name, company, email, message), sent to Tom
 * by the sendBrandInquiry server action. Sits on the black box.
 */
export default function BrandInquiryForm() {
  const t = useTranslations("forBrands.form");
  const tc = useTranslations("contact");
  const tl = useTranslations("leadForm");
  const id = useId();
  const [state, formAction, pending] = useActionState(
    sendBrandInquiry,
    initialState
  );

  if (state.status === "sent") {
    return (
      <p role="status" className="text-[18px] font-bold text-ink">
        {t("sent")}
      </p>
    );
  }

  const errorId = `${id}-error`;
  const hasError = state.status !== "idle";

  return (
    // Submitted via onSubmit, not action={...}: React resets a form after an
    // action, which would wipe the message on a validation error.
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label htmlFor={`${id}-website`}>{tl("honeypot")}</label>
        <input
          id={`${id}-website`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className="text-[14px] font-semibold">
            {tc("name")}
          </label>
          <input
            id={`${id}-name`}
            type="text"
            name="name"
            required
            maxLength={120}
            autoComplete="name"
            className={INPUT_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${id}-company`}
            className="text-[14px] font-semibold"
          >
            {t("company")}
          </label>
          <input
            id={`${id}-company`}
            type="text"
            name="company"
            maxLength={160}
            autoComplete="organization"
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-email`} className="text-[14px] font-semibold">
          {tc("email")}
        </label>
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          className={INPUT_CLASS}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-message`} className="text-[14px] font-semibold">
          {tc("message")}
        </label>
        <textarea
          id={`${id}-message`}
          name="message"
          required
          rows={5}
          maxLength={5000}
          className={`${INPUT_CLASS} resize-y`}
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        aria-describedby={hasError ? errorId : undefined}
        className="min-h-[52px] cursor-pointer self-start bg-brand px-7 text-[16px] font-bold text-ink enabled:hover:bg-ink enabled:hover:text-cream disabled:cursor-default disabled:opacity-70"
      >
        {pending ? tl("sending") : tc("send")}
      </button>
      {hasError && (
        <p id={errorId} role="alert" className="text-[15px] font-bold text-ink">
          {state.status === "missing"
            ? t("missing")
            : state.status === "invalid"
              ? tl("invalidEmail")
              : tl("error")}
        </p>
      )}
    </form>
  );
}
