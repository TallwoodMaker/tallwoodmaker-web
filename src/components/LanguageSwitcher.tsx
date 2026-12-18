"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES, LOCALE_NAMES } from "@/i18n/routing";

/**
 * Language button in the header: a framed language code with an arrow. It
 * opens a panel under it with the eight languages, each named in its own
 * language; the current one has a yellow background.
 *
 * Each row is a real link to the same page in that language. next-intl's
 * Link also stores the choice in the NEXT_LOCALE cookie, which then wins
 * over the browser language on later visits.
 *
 * On a phone the panel is as wide as the screen minus the page gutters: it
 * is positioned against the header bar (the nearest `relative` parent),
 * from 640px up against the button.
 *
 * Keyboard: opening moves focus to the current language, arrow keys move
 * between the rows, Esc closes and returns focus to the button. A click
 * outside, or tabbing out, closes it too.
 */
export default function LanguageSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current
      ?.querySelector<HTMLElement>('[aria-current="true"]')
      ?.focus();

    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const rows = [
        ...(panelRef.current?.querySelectorAll<HTMLElement>("a") ?? []),
      ];
      if (!rows.length) return;
      e.preventDefault();
      const at = rows.indexOf(document.activeElement as HTMLElement);
      const step = e.key === "ArrowDown" ? 1 : -1;
      rows[(at + step + rows.length) % rows.length].focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="static sm:relative"
      onBlur={(e) => {
        // Focus left the button and the panel (Tab): close.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={t("changeLanguage")}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 cursor-pointer items-center gap-2 border-2 border-ink bg-white px-3 text-[13px] font-bold uppercase tracking-[0.08em] text-ink"
      >
        {locale}
        <svg
          width="10"
          height="7"
          viewBox="0 0 10 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          aria-hidden="true"
        >
          <path d="M1 1.5 5 5.5l4-4" />
        </svg>
      </button>
      {open && (
        <div
          id={panelId}
          ref={panelRef}
          className="absolute left-5 right-5 top-[calc(100%+8px)] z-50 border-2 border-ink bg-white sm:left-auto sm:right-0 sm:w-[240px]"
        >
          <div className="border-b border-ink px-4 py-3 label-mono">
            {t("language")}
          </div>
          <ul>
            {LOCALES.map((code) => {
              const current = code === locale;
              return (
                <li key={code}>
                  <Link
                    href={pathname}
                    locale={code}
                    prefetch={false}
                    hrefLang={code}
                    lang={code}
                    aria-current={current ? "true" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-11 items-center justify-between gap-3 px-4 text-[15px] text-ink hover:text-ink focus-visible:outline-offset-[-2px] ${
                      current
                        ? "bg-brand font-bold"
                        : "hover:underline hover:underline-offset-4"
                    }`}
                  >
                    <span>{LOCALE_NAMES[code]}</span>
                    <span className="label-mono">{code}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
