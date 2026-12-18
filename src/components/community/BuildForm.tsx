"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { submitBuild } from "@/lib/community/actions";
import FilePicker from "./FilePicker";
import { useUploads } from "./uploads";

const FIELD =
  "w-full border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted";

/** "I built it": photos of the member's result with a few short notes. */
export default function BuildForm({ postId }: { postId: string }) {
  const t = useTranslations("community.build");
  const te = useTranslations("community.errors");
  const locale = useLocale();
  const router = useRouter();
  const uploads = useUploads(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-primary h-[52px] w-full sm:w-auto"
      >
        {t("button")}
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!uploads.files.length) {
          setError("photos");
          return;
        }
        setError(null);
        startTransition(async () => {
          const uploaded = await uploads.upload();
          if (!uploaded) return;
          const result = await submitBuild({
            postId,
            body: String(data.get("body") ?? ""),
            timeSpent: String(data.get("timeSpent") ?? ""),
            materialCost: String(data.get("materialCost") ?? ""),
            wouldChange: String(data.get("wouldChange") ?? ""),
            uploads: uploaded,
            locale,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          uploads.clear();
          setOpen(false);
          router.refresh();
        });
      }}
      className="flex flex-col gap-5 border-2 border-ink p-5"
    >
      <h3 className="text-[22px] leading-[1.15]">{t("formTitle")}</h3>
      <FilePicker uploads={uploads} allowPdf={false} label={t("photos")} />
      <label className="flex flex-col gap-2 text-[15px] font-bold">
        {t("body")}
        <textarea
          name="body"
          rows={3}
          maxLength={1500}
          className={`${FIELD} py-3 font-normal leading-[1.5]`}
        />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-[15px] font-bold">
          {t("timeSpent")}
          <input name="timeSpent" maxLength={120} className={`${FIELD} h-[52px] font-normal`} />
        </label>
        <label className="flex flex-col gap-2 text-[15px] font-bold">
          {t("materialCost")}
          <input name="materialCost" maxLength={120} className={`${FIELD} h-[52px] font-normal`} />
        </label>
      </div>
      <label className="flex flex-col gap-2 text-[15px] font-bold">
        {t("wouldChange")}
        <textarea
          name="wouldChange"
          rows={2}
          maxLength={800}
          className={`${FIELD} py-3 font-normal leading-[1.5]`}
        />
      </label>
      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {error === "photos" ? t("needPhotos") : te(error)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary h-[52px]">
          {pending ? t("sending") : t("submit")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-11 cursor-pointer px-2 text-[14px] font-bold underline underline-offset-4"
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
