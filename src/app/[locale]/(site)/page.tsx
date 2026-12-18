import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { SHOP_ENABLED } from "@/lib/config";
import { getShopProduct, type ShopProduct } from "@/lib/shopProducts";
import { HOME_FEATURED_PRODUCT_IDS } from "@/config/paths";
import { AI_PRESALE } from "@/config/aiPresale";
import { STATS } from "@/config/stats";
import { getAiPresaleForPage } from "@/lib/aiPresale";
import { formatPrice, formatShortDate } from "@/lib/format";
import { STARTER_FORM_ID } from "@/lib/nav";
import { ProductTile } from "@/components/site/ProductCards";
import {
  ArrowLink,
  Label,
  PhotoSlot,
  StarterListBand,
} from "@/components/site/blocks";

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

/**
 * Homepage: hero with the two paths, the paths side by side, the black AI
 * Woodworker band, the yellow starter list band, three products and a
 * short "about". Premium is not shown here.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tn = await getTranslations("nav");
  const ta = await getTranslations("ai");
  const presale = await getAiPresaleForPage();
  const years = STATS.years;

  const featured = HOME_FEATURED_PRODUCT_IDS.map((id) =>
    getShopProduct(id),
  ).filter((p): p is ShopProduct => !!p && p.available && !p.hidden);

  return (
    <>
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] nav:items-center">
        <div className="flex min-w-0 flex-col items-start gap-6">
          {years !== null && <Label>{t("hero.label", { years })}</Label>}
          <h1 className="text-[clamp(38px,5.4vw,68px)] leading-[1.02]">
            {t("hero.title")}
          </h1>
          <p className="max-w-[560px] text-[19px] leading-[1.55] text-ink-soft">
            {t("hero.text", { years: years ?? "" })}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/build-at-home" className="btn btn-primary">
              {t("hero.ctaHome")}
            </Link>
            <Link href="/own-shop" className="btn btn-secondary">
              {t("hero.ctaShop")}
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          <Image
            src="/images/workshop/hero-panelsaw-centered.jpg"
            alt={t("hero.photoAlt")}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 540px"
            className="object-cover"
          />
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px grid nav:grid-cols-2">
          <div className="flex flex-col items-start gap-5 py-[clamp(40px,6vw,80px)] nav:pr-16">
            <Label>01 / {tn("buildAtHome")}</Label>
            <h2>{t("paths.home.title")}</h2>
            <p className="text-[18px] leading-[1.55] text-ink-soft">
              {t("paths.home.text")}
            </p>
            <ArrowLink href="/build-at-home">{t("paths.home.cta")}</ArrowLink>
          </div>
          <div className="flex flex-col items-start gap-5 border-t border-ink py-[clamp(40px,6vw,80px)] nav:border-l nav:border-t-0 nav:pl-16">
            <Label>02 / {tn("ownShop")}</Label>
            <h2>{t("paths.shop.title")}</h2>
            <p className="text-[18px] leading-[1.55] text-ink-soft">
              {t("paths.shop.text")}
            </p>
            <ArrowLink href="/own-shop">{t("paths.shop.cta")}</ArrowLink>
          </div>
        </div>
      </section>

      {/* The site's one black section: AI Woodworker. No photo of the
          ladder job in the repository yet, so a plain grey area. */}
      <section className="on-dark bg-ink text-white">
        <div className="container-page section-px section-py grid gap-x-16 gap-y-10 nav:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] nav:items-center">
          <div className="flex min-w-0 flex-col items-start gap-5">
            <Label className="text-brand">03 / {tn("ai")}</Label>
            <h2 className="text-white">{ta("title")}</h2>
            <p className="text-[18px] leading-[1.55] text-on-dark-muted">
              {t("ai.text")}
            </p>
            {presale.active && (
              <p className="border-t border-line-dark pt-4 label-mono text-white">
                {t("ai.presaleLine", {
                  price: formatPrice(locale, AI_PRESALE.priceEur),
                  seats: AI_PRESALE.seats,
                  date: formatShortDate(locale, AI_PRESALE.endsAt),
                })}
              </p>
            )}
            <Link href="/ai" className="btn btn-yellow mt-2">
              {t("ai.cta")}
            </Link>
          </div>
          <PhotoSlot className="aspect-[4/3]" />
        </div>
      </section>

      <StarterListBand
        id={STARTER_FORM_ID}
        label={t("lead.label")}
        title={t("lead.title")}
        text={t("lead.text")}
        submitLabel={t("lead.submit")}
        path="general"
      />

      {SHOP_ENABLED && featured.length > 0 && (
        <section className="container-page section-px section-py flex flex-col gap-10">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2>{t("shop.title")}</h2>
            <ArrowLink href="/shop">{t("shop.seeAll")}</ArrowLink>
          </div>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 nav:grid-cols-3">
            {featured.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <section className="section-line">
        <div className="container-page section-px section-py grid gap-x-16 gap-y-10 nav:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] nav:items-center">
          <div className="relative aspect-[4/5] w-full max-w-[440px] overflow-hidden bg-sand">
            <Image
              src="/images/workshop/hero-centered.jpg"
              alt={t("about.portraitAlt")}
              fill
              sizes="(max-width: 640px) 100vw, 440px"
              className="object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col items-start gap-5">
            <h2>{t("about.title")}</h2>
            <p className="text-[18px] leading-[1.6] text-ink-soft">
              {t("about.text", { years: years ?? "" })}
            </p>
            <ArrowLink href="/about">{t("about.cta")}</ArrowLink>
          </div>
        </div>
      </section>
    </>
  );
}
