"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES, LOCALE_NAMES } from "@/i18n/routing";

/**
 * Language code with an arrow, no frame, opening a dropdown of languages named in their
 * own language. Each option is a real link to the same page in that
 * language; next-intl's Link also stores the choice in the locale cookie,
 * which then wins over the browser language on later visits.
 *
 * `variant="list"` renders the options inline (used in the mobile menu).
 */
export default function LanguageSwitcher({
  variant = "dropdown",
  onNavigate,
}: {
  variant?: "dropdown" | "list";
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const options = LOCALES.map((code) => {
    const current = code === locale;
    return (
      <Link
        key={code}
        href={pathname}
        locale={code}
        prefetch={false}
        hrefLang={code}
        lang={code}
        aria-current={current ? "true" : undefined}
        onClick={() => {
          setOpen(false);
          onNavigate?.();
        }}
        className={`flex min-h-11 items-center justify-between gap-3 px-3 text-[14px] text-ink hover:bg-sand hover:text-ink ${
          current ? "bg-sand font-bold" : ""
        }`}
      >
        <span>{LOCALE_NAMES[code]}</span>
        <span className="text-[12px] uppercase text-ink-muted">{code}</span>
      </Link>
    );
  });

  if (variant === "list") {
    return (
      <div>
        <div className="mb-2 text-[15px] font-bold">{t("language")}</div>
        <div className="grid grid-cols-2 gap-1">{options}</div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={t("changeLanguage")}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 cursor-pointer items-center gap-1.5 px-1.5 text-[13px] font-bold uppercase tracking-[0.06em] text-ink"
      >
        {locale}
        <span aria-hidden="true" className="text-[10px]">
          ▾
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-[48px] z-30 flex w-[200px] flex-col border border-ink bg-white">
          {options}
        </div>
      )}
    </div>
  );
}
