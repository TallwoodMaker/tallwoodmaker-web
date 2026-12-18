"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { COMMUNITY } from "@/config/community";
import type { useUploads } from "./uploads";

/** The "add photos" control of a form, with the list of what was picked. */
export default function FilePicker({
  uploads,
  allowPdf,
  label,
}: {
  uploads: ReturnType<typeof useUploads>;
  allowPdf: boolean;
  label: string;
}) {
  const t = useTranslations("community.form");
  const id = useId();
  const { files, add, remove, error, progress } = uploads;
  const full = files.length >= COMMUNITY.maxPhotos;

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[15px] font-bold">{label}</span>
      {files.length > 0 && (
        <ul className="flex flex-col border-t border-ink">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex min-h-12 items-center justify-between gap-3 border-b border-ink py-1.5 text-[15px]"
            >
              <span className="min-w-0 truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => remove(index)}
                className="min-h-11 flex-none cursor-pointer px-2 text-[14px] font-bold underline underline-offset-4"
              >
                {t("removeFile")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <div>
          <input
            id={id}
            type="file"
            multiple
            accept={
              allowPdf
                ? "image/jpeg,image/png,image/webp,application/pdf"
                : "image/jpeg,image/png,image/webp"
            }
            onChange={(event) => {
              add(event.target.files);
              event.target.value = "";
            }}
            className="sr-only peer"
          />
          <label
            htmlFor={id}
            className="btn btn-secondary w-full cursor-pointer peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 sm:w-auto"
          >
            {files.length ? t("addMore") : allowPdf ? t("addFiles") : t("addPhotos")}
          </label>
        </div>
      )}
      <p className="text-[13px] leading-[1.45] text-ink-muted">
        {allowPdf ? t("filesHint") : t("photosHint")}
      </p>
      {progress && (
        <p role="status" className="text-[14px] font-bold">
          {t("uploading", { done: progress.done, total: progress.total })}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[14px] font-bold">
          {t(`uploadError.${error}`)}
        </p>
      )}
    </div>
  );
}
