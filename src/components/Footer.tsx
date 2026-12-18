import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import CookieSettingsLink from "@/components/cookies/CookieSettingsLink";

const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/tallwoodmaker" },
  { label: "YouTube", href: "https://www.youtube.com/@tallwoodmaker" },
  { label: "TikTok", href: "https://www.tiktok.com/@tallwoodmaker" },
];

const MAIN_LINK =
  "inline-flex min-h-11 items-center text-[15px] font-bold text-ink underline-offset-[6px] hover:underline hover:decoration-brand hover:decoration-[3px]";
const SMALL_LINK =
  "inline-flex min-h-11 items-center text-left text-[14px] text-ink-muted underline-offset-4 hover:text-ink hover:underline";

/**
 * Site footer: name and motto on the left, the social profiles, For brands
 * and Contact in the middle, the company on the right. Under a thin line:
 * Videos and the legal pages.
 */
export default function Footer() {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");

  return (
    <footer className="border-t-2 border-ink bg-white">
      <div className="container-page section-px flex flex-col gap-x-10 gap-y-6 py-10 nav:flex-row nav:items-start nav:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[22px] font-black leading-none tracking-[-0.02em]">
            TallWoodMaker
          </span>
          <span className="text-[15px] text-ink-muted">{tn("tagline")}</span>
        </div>

        <nav aria-label={t("linksLabel")}>
          <ul className="flex flex-wrap gap-x-7">
            {SOCIAL_LINKS.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={MAIN_LINK}
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <Link href="/for-brands" className={MAIN_LINK}>
                {t("forBrands")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className={MAIN_LINK}>
                {t("contact")}
              </Link>
            </li>
          </ul>
        </nav>

        <span className="text-[14px] text-ink-muted nav:pt-2.5">
          {t("copyright")}
        </span>
      </div>

      <div className="border-t border-ink">
        <ul className="container-page section-px flex flex-wrap gap-x-7 py-3">
          <li>
            <Link href="/videos" className={SMALL_LINK}>
              {t("videos")}
            </Link>
          </li>
          <li>
            <Link href="/terms" className={SMALL_LINK}>
              {t("terms")}
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={SMALL_LINK}>
              {t("privacy")}
            </Link>
          </li>
          <li>
            <Link href="/cookies" className={SMALL_LINK}>
              {t("cookiePolicy")}
            </Link>
          </li>
          <li>
            <CookieSettingsLink className={`${SMALL_LINK} cursor-pointer`} />
          </li>
        </ul>
      </div>
    </footer>
  );
}
