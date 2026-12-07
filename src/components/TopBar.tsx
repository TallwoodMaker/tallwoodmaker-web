import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { STARTER_FORM_HREF } from "@/lib/nav";

/**
 * Yellow announcement strip above the header. Its link goes straight to
 * the starter list form on the homepage.
 */
export default function TopBar() {
  const t = useTranslations("topBar");

  return (
    <div className="bg-brand px-4 py-1 text-center text-[14px] font-medium text-ink">
      {t("text")}{" "}
      <Link
        href={STARTER_FORM_HREF}
        className="ml-1.5 inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
      >
        {t("cta")} →
      </Link>
    </div>
  );
}
