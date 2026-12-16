import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LogoMark } from "@/components/Logo";
import CookieSettingsLink from "@/components/cookies/CookieSettingsLink";
import { PREMIUM_ENABLED } from "@/lib/config";

const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/tallwoodmaker" },
  { label: "YouTube", href: "https://www.youtube.com/@tallwoodmaker" },
  { label: "TikTok", href: "https://www.tiktok.com/@tallwoodmaker" },
];

const LINK_CLASS =
  "inline-flex min-h-10 items-center text-left text-on-dark underline-offset-[5px] hover:text-on-dark hover:underline";

/** A column of links under a plain-text title. */
function Column({
  title,
  children,
  className = "",
  listClassName = "flex flex-col",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  listClassName?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-2 text-[15px] font-bold">{title}</div>
      <ul className={`text-[15px] ${listClassName}`}>{children}</ul>
    </div>
  );
}

export default function Footer() {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");

  return (
    <footer className="on-dark border-t-[6px] border-brand bg-ink text-on-dark">
      <div className="container-page section-px grid gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr]">
        <div className="flex flex-col items-start gap-4 sm:col-span-2 lg:col-span-1">
          <LogoMark />
          <span className="text-[14px]">
            {t("copyright", { year: new Date().getFullYear() })}
          </span>
        </div>

        {/* The site's own pages, in two columns under one title. */}
        <Column
          title={tn("mainLabel")}
          className="lg:col-span-2"
          listClassName="grid grid-cols-2 gap-x-8"
        >
          <li>
            <Link href="/" className={LINK_CLASS}>
              {tn("start")}
            </Link>
          </li>
          <li>
            <Link href="/shop" className={LINK_CLASS}>
              {tn("plans")}
            </Link>
          </li>
          <li>
            <Link href="/videos" className={LINK_CLASS}>
              {tn("videos")}
            </Link>
          </li>
          <li>
            <Link href="/about" className={LINK_CLASS}>
              {tn("about")}
            </Link>
          </li>
          <li>
            <Link href="/ai" className={LINK_CLASS}>
              {t("aiCourse")}
            </Link>
          </li>
          <li>
            <Link href="/from-zero" className={LINK_CLASS}>
              {t("fromZero")}
            </Link>
          </li>
          {PREMIUM_ENABLED && (
            <li>
              <Link href="/premium" className={LINK_CLASS}>
                {tn("premium")}
              </Link>
            </li>
          )}
          <li>
            <Link href="/for-brands" className={LINK_CLASS}>
              {t("forBrands")}
            </Link>
          </li>
          <li>
            <Link href="/contact" className={LINK_CLASS}>
              {t("contact")}
            </Link>
          </li>
        </Column>

        <Column title={t("social")}>
          {SOCIAL_LINKS.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                {label}
              </a>
            </li>
          ))}
        </Column>

        <Column title={t("legal")}>
          <li>
            <Link href="/terms" className={LINK_CLASS}>
              {t("terms")}
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={LINK_CLASS}>
              {t("privacy")}
            </Link>
          </li>
          <li>
            <Link href="/cookies" className={LINK_CLASS}>
              {t("cookiePolicy")}
            </Link>
          </li>
          <li>
            <CookieSettingsLink className={`${LINK_CLASS} cursor-pointer`} />
          </li>
        </Column>
      </div>
    </footer>
  );
}
