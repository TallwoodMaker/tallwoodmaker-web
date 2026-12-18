"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  deleteMyBuild,
  deleteMyComment,
  deleteMyPost,
  reportContent,
} from "@/lib/community/actions";

const LINK =
  "min-h-11 cursor-pointer text-[13px] font-bold text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:text-ink";

/**
 * "Report" (everyone) and "Delete" (the author) under a post, a comment
 * or a build. Both ask once more before doing anything.
 */
export default function ItemActions({
  kind,
  id,
  canDelete,
  afterDelete,
}: {
  kind: "post" | "comment" | "build";
  id: string;
  canDelete: boolean;
  /** Where to go once a post is gone. */
  afterDelete?: string;
}) {
  const t = useTranslations("community.actions");
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "report" | "delete" | "reported">("idle");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  if (mode === "reported") {
    return (
      <p role="status" className="text-[13px] font-bold">
        {t("reported")}
      </p>
    );
  }

  if (mode === "report") {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const reason = String(new FormData(event.currentTarget).get("reason") ?? "");
          startTransition(async () => {
            const result = await reportContent({ kind, id, reason });
            if (result.ok) setMode("reported");
            else setError(true);
          });
        }}
        className="flex w-full flex-col gap-2.5 border-2 border-ink p-4"
      >
        <label className="flex flex-col gap-2 text-[14px] font-bold">
          {t("reportReason")}
          <textarea
            name="reason"
            rows={2}
            maxLength={500}
            className="w-full border-2 border-ink bg-white px-3 py-2 text-[16px] font-normal"
          />
        </label>
        {error && (
          <p role="alert" className="text-[14px] font-bold">
            {t("failed")}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary">
            {t("sendReport")}
          </button>
          <button type="button" onClick={() => setMode("idle")} className={LINK}>
            {t("cancel")}
          </button>
        </div>
      </form>
    );
  }

  if (mode === "delete") {
    return (
      <div className="flex w-full flex-wrap items-center gap-3 border-2 border-ink p-4">
        <p className="w-full text-[15px] font-bold">{t(`confirmDelete.${kind}`)}</p>
        {error && (
          <p role="alert" className="w-full text-[14px] font-bold">
            {t("failed")}
          </p>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result =
                kind === "post"
                  ? await deleteMyPost(id)
                  : kind === "comment"
                    ? await deleteMyComment(id)
                    : await deleteMyBuild(id);
              if (!result.ok) {
                setError(true);
                return;
              }
              if (kind === "post") router.push(afterDelete ?? "/community/feed");
              else router.refresh();
            })
          }
          className="btn btn-primary"
        >
          {t("delete")}
        </button>
        <button type="button" onClick={() => setMode("idle")} className={LINK}>
          {t("cancel")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5">
      {canDelete && (
        <button type="button" onClick={() => setMode("delete")} className={LINK}>
          {t("delete")}
        </button>
      )}
      <button type="button" onClick={() => setMode("report")} className={LINK}>
        {t("report")}
      </button>
    </div>
  );
}
