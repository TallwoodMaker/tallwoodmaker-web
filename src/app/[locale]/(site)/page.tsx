import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { SHOP_ENABLED } from "@/lib/config";
import { getShopProduct, type ShopProduct } from "@/lib/shopProducts";
import { HOME_FEATURED_PRODUCT_IDS } from "@/config/paths";
import { BRAND_LOGOS } from "@/config/proof";
import ProofStats, { useProofStats } from "@/components/site/ProofStats";
import PathCards from "@/components/site/PathCards";
import ComingCourses from "@/components/site/CourseTeaser";
import { FeaturedProductCard } from "@/components/site/ProductCards";
import LeadForm from "@/components/LeadForm";
import { STARTER_FORM_ID } from "@/lib/nav";

// Three shop photos from the About gallery for the "Real jobs" strip: one
// wide, two below it. The section hides itself if fewer than 3 are listed.
const REAL_JOB_PHOTOS = [
  { src: "/images/workshop/workshop-4.jpg", altKey: "panelSaw" },
  { src: "/images/workshop/workshop-3.jpg", altKey: "edgeBander" },
  { src: "/images/workshop/workshop-1.jpg", altKey: "cnc" },
] as const;

const WHY_ITEMS = ["board", "order", "walls", "charge"] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.home" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/",
    title: t("title"),
    absoluteTitle: true,
    description: t("description"),
  });
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const featured = HOME_FEATURED_PRODUCT_IDS.map((id) =>
    getShopProduct(id),
  ).filter((p): p is ShopProduct => !!p && p.available);

  return (
    <>
      <Hero />
      <ProofStrip />
      <WhySection />
      <TwoPaths />
      <ComingCourses courses={["ai", "zero"]} />
      <LeadMagnet />
      {SHOP_ENABLED && featured.length > 0 && <Plans products={featured} />}
      {REAL_JOB_PHOTOS.length >= 3 && <RealJobs />}
      <AboutTeaser />
    </>
  );
}

function Hero() {
  const t = useTranslations("home.hero");

  return (
    <section className="container-page section-px flex flex-wrap items-center gap-x-14 gap-y-10 pb-[clamp(40px,6vw,72px)] pt-[clamp(40px,7vw,72px)]">
      <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-6">
        <div className="text-[15px] font-bold">{t("eyebrow")}</div>
        <h1 className="text-[clamp(34px,4.6vw,56px)] font-bold leading-[1.05] tracking-[-0.02em]">
          {t.rich("title", {
            mark: (chunks) => <span>{chunks}</span>,
          })}
        </h1>
        <p className="max-w-[560px] text-[19px] leading-[1.55]">{t("text")}</p>
        <div className="mt-2">
          <PathCards />
        </div>
      </div>
      <div className="relative min-w-0 flex-[1_1_460px]">
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          <Image
            src="/images/workshop/hero-panelsaw-centered.jpg"
            alt={t("photoAlt")}
            fill
            priority
            sizes="(max-width: 960px) 100vw, 560px"
            className="object-cover"
          />
        </div>
        <div className="absolute bottom-4 left-4 flex flex-col gap-0.5 bg-white px-3.5 py-3">
          <span className="text-[15px] font-semibold">{t("nameTag")}</span>
          <span className="text-[13px] text-ink-muted">{t("nameTagRole")}</span>
        </div>
        <div className="absolute right-4 top-4 bg-ink px-3.5 py-2 text-[13px] font-medium text-cream sm:bottom-4 sm:top-auto">
          {t("badge")}
        </div>
      </div>
    </section>
  );
}

function ProofStrip() {
  const t = useTranslations("home.proof");
  const stats = useProofStats();

  if (stats.length === 0 && BRAND_LOGOS.length === 0) return null;

  return (
    <section aria-label={t("label")} className="border-y border-border">
      <ProofStats />
      {BRAND_LOGOS.length > 0 && (
        <div className="container-page section-px flex flex-wrap items-center gap-7 pb-7">
          <span className="font-bold text-[12px] text-ink-muted">
            {t("workedWith")}
          </span>
          {BRAND_LOGOS.map((logo) => (
            <Image
              key={logo.name}
              src={logo.src}
              alt={logo.name}
              width={120}
              height={40}
              className="h-8 w-auto object-contain"
            />
          ))}
        </div>
      )}
    </section>
  );
}

function WhySection() {
  const t = useTranslations("home.why");

  return (
    <section className="container-page section-px section-py flex flex-col gap-10">
      <div className="flex max-w-[820px] flex-col gap-4">
        <div className="text-[15px] font-bold">{t("eyebrow")}</div>
        <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
          {t("title")}
        </h2>
        <p className="text-[18px] leading-[1.6]">{t("text")}</p>
      </div>
      <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
        {WHY_ITEMS.map((key) => (
          <div
            key={key}
            className="flex flex-col gap-2 border-t border-ink py-5"
          >
            <h3 className="text-[20px] font-bold leading-[1.2]">
              {t(`items.${key}.title`)}
            </h3>
            <p className="text-[15px] leading-[1.5] text-ink-muted">
              {t(`items.${key}.text`)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CheckList({ points }: { points: string[] }) {
  return (
    <ul className="flex flex-col gap-3 text-[16px]">
      {points.map((point) => (
        <li key={point} className="flex gap-2.5">
          <span aria-hidden="true">✓</span>
          {point}
        </li>
      ))}
    </ul>
  );
}

function TwoPaths() {
  const t = useTranslations("home.paths");
  const tp = useTranslations("paths");

  return (
    <section className="container-page section-px section-py flex flex-col gap-10 border-t border-border">
      <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
        {t("title")}
      </h2>
      <div className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5 border border-border bg-white p-[clamp(24px,4vw,32px)]">
          <span className="text-[15px] font-bold">{tp("home")}</span>
          <h3 className="text-[clamp(24px,3vw,30px)] font-bold leading-[1.1]">
            {t("home.title")}
          </h3>
          <CheckList points={t.raw("home.points") as string[]} />
          <Link
            href="/build-at-home"
            className="mt-auto inline-flex min-h-11 items-center self-start text-[16px] font-bold underline underline-offset-4 hover:decoration-2"
          >
            {t("home.cta")}
          </Link>
        </div>
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5 border border-border bg-white p-[clamp(24px,4vw,32px)]">
          <span className="text-[15px] font-bold">{tp("shop")}</span>
          <h3 className="text-[clamp(24px,3vw,30px)] font-bold leading-[1.1]">
            {t("shop.title")}
          </h3>
          <CheckList points={t.raw("shop.points") as string[]} />
          <Link
            href="/own-shop"
            className="mt-auto inline-flex min-h-11 items-center self-start text-[16px] font-bold underline underline-offset-4 hover:decoration-2"
          >
            {t("shop.cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function LeadMagnet() {
  const t = useTranslations("home.lead");

  return (
    <section id="start" className="scroll-mt-4 bg-brand">
      <div className="container-page section-px section-py flex flex-col gap-4">
        <div className="text-[15px] font-bold">{t("eyebrow")}</div>
        <h2 className="max-w-[820px] text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
          {t("title")}
        </h2>
        <p className="text-[18px] leading-[1.5]">{t("text")}</p>
        <div className="mt-1 max-w-[620px]">
          <LeadForm
            id={STARTER_FORM_ID}
            source="starter-list"
            path="general"
            submitLabel={t("submit")}
          />
        </div>
      </div>
    </section>
  );
}

function Plans({ products }: { products: ShopProduct[] }) {
  const t = useTranslations("home.plans");

  return (
    <section
      id="plans"
      className="container-page section-px section-py flex flex-col gap-9"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <div className="text-[15px] font-bold">{t("eyebrow")}</div>
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
            {t("title")}
          </h2>
        </div>
        <Link
          href="/shop"
          className="inline-flex min-h-11 items-center text-[16px] font-bold underline underline-offset-4 hover:decoration-2"
        >
          {t("seeAll")}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <FeaturedProductCard key={product.id} product={product} />
        ))}
      </div>
      <p className="text-[14px] text-ink-muted">{t("note")}</p>
    </section>
  );
}

function RealJobs() {
  const t = useTranslations("home.realJobs");
  const tg = useTranslations("gallery");

  return (
    <section className="border-t border-border">
      <div className="container-page section-px section-py flex flex-col gap-9">
        <div className="flex flex-col gap-2.5">
          <div className="text-[15px] font-bold">{t("eyebrow")}</div>
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
            {t("title")}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {REAL_JOB_PHOTOS.map((photo, i) => (
            <div
              key={photo.src}
              className={`relative overflow-hidden bg-sand ${
                i === 0
                  ? "aspect-[4/3] sm:col-span-2 sm:aspect-[16/9]"
                  : "aspect-[4/3]"
              }`}
            >
              <Image
                src={photo.src}
                alt={tg(photo.altKey)}
                fill
                sizes={
                  i === 0
                    ? "(max-width: 1280px) 100vw, 1232px"
                    : "(max-width: 640px) 100vw, 620px"
                }
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AboutTeaser() {
  const t = useTranslations("home.about");

  return (
    <section
      id="about"
      className="container-page section-px section-py flex flex-wrap items-center gap-x-14 gap-y-10 border-t border-border"
    >
      <div className="relative aspect-[4/5] w-full max-w-[480px] flex-[1_1_380px] overflow-hidden bg-sand">
        <Image
          src="/images/workshop/hero-centered.jpg"
          alt={t("portraitAlt")}
          fill
          sizes="(max-width: 640px) 100vw, 480px"
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[18px]">
        <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
          {t("title")}
        </h2>
        <p className="text-[18px] leading-[1.6]">{t("p1")}</p>
        <p className="text-[18px] leading-[1.6]">{t("p2")}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-8 gap-y-1">
          <Link
            href="/build-at-home"
            className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:decoration-2"
          >
            {t("homeCta")}
          </Link>
          <Link
            href="/own-shop"
            className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:decoration-2"
          >
            {t("shopCta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
