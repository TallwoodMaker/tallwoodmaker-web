"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useConsent } from "./ConsentContext";

export default function CookieBanner() {
  const {
    showBanner,
    showPreferences,
    acceptAll,
    rejectNonEssential,
    openPreferences,
  } = useConsent();
  const t = useTranslations("cookies");

  // Hide behind the preferences modal rather than stacking both — showBanner
  // itself stays derived purely from ready/hasDecision in ConsentContext.
  if (!showBanner || showPreferences) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 pb-4 sm:pb-6">
      <div className="container-page section-px">
        <div className="flex flex-col gap-4 border border-ink bg-white px-6 py-6 text-ink sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] leading-[1.6]">
            {t.rich("bannerText", {
              link: (chunks) => (
                <Link
                  href="/cookies"
                  className="underline underline-offset-2 hover:decoration-2"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openPreferences}
              className="min-h-11 cursor-pointer text-[14px] font-bold text-ink underline underline-offset-2 hover:decoration-2"
            >
              {t("manage")}
            </button>
            <button
              type="button"
              onClick={rejectNonEssential}
              className="min-h-11 cursor-pointer border border-ink bg-white px-5 py-2.5 text-[14px] font-bold text-ink"
            >
              {t("reject")}
            </button>
            <button
              type="button"
              onClick={acceptAll}
              className="min-h-11 cursor-pointer bg-brand px-5 py-2.5 text-[14px] font-bold text-ink enabled:hover:bg-ink enabled:hover:text-cream"
            >
              {t("accept")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
