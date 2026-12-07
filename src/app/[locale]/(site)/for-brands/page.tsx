import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import {
  AI_INSTAGRAM,
  BRAND_INQUIRY_EMAIL,
  MEDIA_KIT_URL,
  PAST_COLLABORATIONS,
  PLATFORM_URLS,
} from "@/config/brands";
import { PLATFORMS, PLATFORM_LABELS } from "@/config/social";
import { STATS } from "@/config/stats";
import { formatProofCount } from "@/lib/format";
import ProofStats, { useProofStats } from "@/components/site/ProofStats";
import BrandInquiryForm from "@/components/site/BrandInquiryForm";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/for-brands">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.forBrands" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/for-brands",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ForBrandsPage({
  params,
}: PageProps<"/[locale]/for-brands">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ForBrands />;
}

function ForBrands() {
  const t = useTranslations("forBrands");
  const ta = useTranslations("ai");

  // Same source as the homepage proof strip (src/config/stats.ts).
  const stats = useProofStats();
  const followers = STATS.followers;
  const platforms = followers
    ? PLATFORMS.map((platform) => ({
        platform,
        followers: followers[platform],
      }))
    : [];

  return (
    <>
      <section className="container-page section-px flex flex-col gap-5 pb-12 pt-[clamp(40px,7vw,72px)]">
        <h1 className="max-w-[860px] text-[clamp(38px,5vw,64px)] font-bold leading-[1.03] tracking-[-0.03em]">
          {t("title")}
        </h1>
        <p className="max-w-[680px] text-[19px] leading-[1.55] text-ink-soft">
          {t("p1")}
        </p>
        <p className="max-w-[680px] text-[19px] leading-[1.55] text-ink-soft">
          {t("p2")}
        </p>
        {MEDIA_KIT_URL && (
          <a
            href={MEDIA_KIT_URL}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center self-start rounded-[10px] bg-ink px-[22px] py-3 font-semibold text-cream hover:text-cream"
          >
            {t("mediaKit")}
          </a>
        )}
      </section>

      {(stats.length > 0 || platforms.length > 0) && (
        <section aria-label={t("statsTitle")} className="border-y border-border bg-white">
          {platforms.length > 0 && (
            <div className="container-page section-px grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 pt-8">
              {platforms.map(({ platform, followers: count }) => (
                <a
                  key={platform}
                  href={PLATFORM_URLS[platform]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col gap-1 text-ink hover:text-ink"
                >
                  <span className="text-[14px] font-semibold group-hover:underline">
                    {PLATFORM_LABELS[platform]}
                  </span>
                  <span className="font-display text-[36px] font-bold leading-tight">
                    {formatProofCount(count)}
                  </span>
                  <span className="text-[14px] text-ink-muted">
                    {t("followers")}
                  </span>
                </a>
              ))}
            </div>
          )}
          <ProofStats />
        </section>
      )}

      {PAST_COLLABORATIONS.length > 0 && (
        <section className="container-page section-px flex flex-col gap-6 pt-[clamp(48px,7vw,80px)]">
          <h2 className="text-[clamp(28px,3.2vw,42px)] font-bold tracking-[-0.03em]">
            {t("pastTitle")}
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PAST_COLLABORATIONS.map((item) => (
              <li
                key={item.brand}
                className="flex flex-col gap-1.5 rounded-[14px] border border-border bg-white p-6"
              >
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-[22px] font-bold text-ink underline-offset-4 hover:text-ink hover:underline"
                  >
                    {item.brand}
                  </a>
                ) : (
                  <span className="font-display text-[22px] font-bold">
                    {item.brand}
                  </span>
                )}
                {item.note && (
                  <span className="text-[15px] text-ink-soft">{item.note}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-page section-px pt-[clamp(48px,7vw,80px)]">
        <div className="flex flex-col gap-4 rounded-[20px] border-[1.5px] border-ink bg-white p-[clamp(24px,5vw,48px)]">
          <h2 className="text-[clamp(28px,3.2vw,42px)] font-bold tracking-[-0.03em]">
            {t("aiTitle")}
          </h2>
          <p className="max-w-[680px] text-[17px] leading-[1.55] text-ink-soft">
            {t("aiText")}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              href={AI_INSTAGRAM.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4 hover:text-ink"
            >
              Instagram · {AI_INSTAGRAM.handle}
            </a>
            <Link
              href="/ai"
              className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4 hover:text-ink"
            >
              {ta("name")} →
            </Link>
          </div>
        </div>
      </section>

      <section
        id="contact"
        className="container-page section-px scroll-mt-4 py-[clamp(48px,7vw,80px)]"
      >
        <div className="flex flex-col gap-6 rounded-[20px] bg-ink p-[clamp(24px,5vw,48px)] text-cream">
          <div className="flex flex-col gap-4">
            <h2 className="text-[clamp(28px,3.2vw,42px)] font-bold tracking-[-0.03em]">
              {t("contactTitle")}
            </h2>
            <p className="max-w-[560px] text-[17px] leading-[1.55] text-on-dark">
              {t("contactText")}
            </p>
          </div>
          <div className="max-w-[640px]">
            <BrandInquiryForm />
          </div>
          <a
            href={`mailto:${BRAND_INQUIRY_EMAIL}`}
            className="inline-flex min-h-11 items-center self-start text-[16px] font-medium text-cream underline-offset-4 hover:text-cream hover:underline"
          >
            {BRAND_INQUIRY_EMAIL}
          </a>
        </div>
      </section>
    </>
  );
}
