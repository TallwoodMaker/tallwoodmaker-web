import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const CARD =
  "group flex min-w-0 flex-[1_1_240px] flex-col gap-1 border border-border bg-white p-6 text-ink hover:border-ink hover:bg-brand hover:text-ink focus-visible:border-ink focus-visible:bg-brand";

/** "Where are you right now?" — the two path link cards. */
export default function PathCards() {
  const t = useTranslations("pathCards");

  return (
    <div className="flex flex-col gap-3">
      <div className="text-[15px] font-bold">{t("question")}</div>
      <div className="flex flex-wrap gap-4">
        <Link href="/build-at-home" className={CARD}>
          <span className="text-[17px] font-bold underline underline-offset-4 group-hover:decoration-2">
            {t("home.title")}
          </span>
          <span className="text-[15px] text-ink-muted group-hover:text-ink group-focus-visible:text-ink">
            {t("home.text")}
          </span>
        </Link>
        <Link href="/own-shop" className={CARD}>
          <span className="text-[17px] font-bold underline underline-offset-4 group-hover:decoration-2">
            {t("shop.title")}
          </span>
          <span className="text-[15px] text-ink-muted group-hover:text-ink group-focus-visible:text-ink">
            {t("shop.text")}
          </span>
        </Link>
      </div>
    </div>
  );
}
