import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { STARTER_FORM_HREF } from "@/lib/nav";

/**
 * Black announcement strip above the header (black, not yellow: a yellow
 * strip right above the yellow logo would merge with it). Its link goes
 * straight to the starter list form on the homepage.
 */
export default function TopBar() {
  const t = useTranslations("topBar");

  return (
    <div className="on-dark flex min-h-9 flex-wrap items-center justify-center gap-x-2 bg-ink px-4 py-1.5 text-center text-[13px] leading-[1.35] text-cream">
      <span>{t("text")}</span>
      <Link
        href={STARTER_FORM_HREF}
        className="font-bold text-cream underline underline-offset-[3px] hover:text-cream hover:decoration-brand"
      >
        {t("cta")}
      </Link>
    </div>
  );
}
