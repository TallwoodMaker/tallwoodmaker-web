import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { LOCALES, type Locale } from "@/i18n/routing";
import { BRAND_INQUIRY_EMAIL } from "@/config/brands";
import { STATS, totalFollowers } from "@/config/stats";
import { formatProofCount } from "@/lib/format";
import { ArrowLink, Label, YellowTag } from "@/components/site/blocks";

// Finished jobs for clients (public/projects). Alt texts: about.jobs.<key>.
const JOBS = [
  { src: "/projects/kitchen-wide.jpg", key: "kitchen" },
  { src: "/projects/living-wall.jpg", key: "living" },
  { src: "/projects/dining.jpg", key: "dining" },
] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.about" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/about",
    title: t("title"),
    description: t("description"),
  });
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const tn = await getTranslations("nav");

  const years = STATS.years;
  const followers = totalFollowers();
  // A number that isn't in src/config/stats.ts is left out, never guessed.
  const stats = [
    years !== null && { value: String(years), label: t("stats.years") },
    followers !== null && {
      value: formatProofCount(followers),
      label: t("stats.followers"),
    },
    { value: String(LOCALES.length), label: t("stats.languages") },
  ].filter((stat): stat is { value: string; label: string } => !!stat);

  return (
    <>
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] nav:items-center">
        <div className="relative aspect-[4/5] w-full max-w-[480px] overflow-hidden bg-sand">
          <Image
            src="/images/workshop/hero-centered.jpg"
            alt={t("photoAlt")}
            fill
            priority
            sizes="(max-width: 640px) 100vw, 480px"
            className="object-cover"
          />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1>{t("title")}</h1>
          <p className="max-w-[620px] text-[19px] leading-[1.6] text-ink-soft">
            {t("p1", { years: years ?? "" })}
          </p>
          <p className="max-w-[620px] text-[19px] leading-[1.6] text-ink-soft">
            {t("p2")}
          </p>
          <YellowTag>{tn("tagline")}</YellowTag>
        </div>
      </section>

      <section className="section-line">
        <dl className="container-page section-px grid nav:grid-cols-3">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className={`flex flex-col gap-2 py-[clamp(28px,4vw,48px)] ${
                i > 0
                  ? "border-t border-ink nav:border-l nav:border-t-0 nav:pl-10"
                  : ""
              } ${i < stats.length - 1 ? "nav:pr-10" : ""}`}
            >
              <dt className="order-2 text-[16px] leading-[1.45] text-ink-soft">
                {stat.label}
              </dt>
              <dd className="font-display text-[clamp(48px,6vw,80px)] leading-none">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex flex-col gap-10">
          <h2>{t("jobsTitle")}</h2>
          <div className="grid gap-6 nav:grid-cols-3">
            {JOBS.map((job) => (
              <div
                key={job.key}
                className="relative aspect-[4/3] overflow-hidden bg-sand"
              >
                <Image
                  src={job.src}
                  alt={t(`jobs.${job.key}`)}
                  fill
                  sizes="(max-width: 900px) 100vw, 400px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px grid nav:grid-cols-2">
          <div className="flex flex-col items-start gap-4 py-[clamp(40px,6vw,80px)] nav:pr-16">
            <Label>{t("brands.label")}</Label>
            <h2>{t("brands.title")}</h2>
            <p className="text-[18px] leading-[1.55] text-ink-soft">
              {t("brands.text")}
            </p>
            <ArrowLink href="/for-brands">{t("brands.cta")}</ArrowLink>
          </div>
          <div className="flex flex-col items-start gap-4 border-t border-ink py-[clamp(40px,6vw,80px)] nav:border-l nav:border-t-0 nav:pl-16">
            <Label>{t("contact.label")}</Label>
            <h2>{t("contact.title")}</h2>
            <a
              href={`mailto:${BRAND_INQUIRY_EMAIL}`}
              className="inline-flex min-h-11 items-center break-all text-[18px] font-bold link-action"
            >
              {BRAND_INQUIRY_EMAIL}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
