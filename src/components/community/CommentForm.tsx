"use client";

import { useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { addComment } from "@/lib/community/actions";

/** Comment box under a post, or the reply box under a comment. */
export default function CommentForm({
  postId,
  parentId,
  compact = false,
}: {
  postId: string;
  parentId?: string;
  compact?: boolean;
}) {
  const t = useTranslations("community.comments");
  const te = useTranslations("community.errors");
  const locale = useLocale();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(!compact);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 cursor-pointer text-[14px] font-bold underline decoration-brand decoration-2 underline-offset-4"
      >
        {t("reply")}
      </button>
    );
  }

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        const body = String(new FormData(event.currentTarget).get("body") ?? "");
        setError(null);
        startTransition(async () => {
          const result = await addComment({ postId, parentId, body, locale });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          form.current?.reset();
          if (compact) setOpen(false);
          router.refresh();
        });
      }}
      className="flex flex-col gap-3"
    >
      <label className="flex flex-col gap-2">
        <span className={compact ? "sr-only" : "text-[15px] font-bold"}>
          {compact ? t("reply") : t("add")}
        </span>
        <textarea
          name="body"
          required
          rows={compact ? 2 : 3}
          maxLength={4000}
          autoFocus={compact}
          placeholder={t("placeholder")}
          className="w-full border-2 border-ink bg-white px-4 py-3 text-[16px] leading-[1.5] text-ink placeholder:text-ink-muted"
        />
      </label>
      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {te(error)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? t("sending") : compact ? t("sendReply") : t("send")}
        </button>
        {compact && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 cursor-pointer px-2 text-[14px] font-bold underline underline-offset-4"
          >
            {t("cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
