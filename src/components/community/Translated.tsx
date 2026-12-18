"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Shown } from "@/lib/community/types";

/**
 * A member's text in the reader's language. When it is a translation, a
 * small line under it names the original language and switches between
 * the two ("Translated from Polish · Show original").
 */
export default function Translated({
  shown,
  as: Tag = "div",
  className = "",
  noteClassName = "",
}: {
  shown: Shown;
  as?: "div" | "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  noteClassName?: string;
}) {
  const t = useTranslations("community.translation");
  const [original, setOriginal] = useState(false);
  if (!shown.text && !shown.original) return null;
  const translated = shown.original !== undefined;
  const text = translated && original ? shown.original! : shown.text;

  return (
    <>
      <Tag className={`whitespace-pre-line break-words ${className}`}>{text}</Tag>
      {translated && (
        <p className={`mt-1.5 text-[13px] leading-[1.4] text-ink-muted ${noteClassName}`}>
          {shown.fromName
            ? t("from", { language: shown.fromName })
            : t("translated")}
          {" · "}
          <button
            type="button"
            onClick={() => setOriginal((value) => !value)}
            className="min-h-6 cursor-pointer font-bold text-ink underline decoration-brand decoration-2 underline-offset-4"
          >
            {original ? t("showTranslation") : t("showOriginal")}
          </button>
        </p>
      )}
    </>
  );
}
