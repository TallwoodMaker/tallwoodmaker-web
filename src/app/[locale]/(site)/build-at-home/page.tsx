import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { SHOP_ENABLED } from "@/lib/config";
import { HOME_START_PRODUCT_IDS } from "@/config/paths";
import { LONG_FORM_VIDEOS } from "@/config/videos";
import { getShopProduct, type ShopProduct } from "@/lib/shopProducts";
import { STARTER_FORM_ID } from "@/lib/nav";
import { ProductTile } from "@/components/site/ProductCards";
import VideoCard from "@/components/site/VideoCard";
import { ArrowLink, Label, StarterListBand } from "@/components/site/blocks";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/build-at-home">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.buildAtHome" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/build-at-home",
    title: t("title"),
    description: t("description"),
  });
}

export default async function BuildAtHomePage({
  params,
}: PageProps<"/[locale]/build-at-home">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BuildAtHome />;
}

const STEPS = ["plan", "order", "assemble"] as const;

function BuildAtHome() {
  const t = useTranslations("buildAtHome");
  const th = useTranslations("home.lead");

  const products = HOME_START_PRODUCT_IDS.map((id) =>
    getShopProduct(id),
  ).filter((p): p is ShopProduct => !!p && p.available && !p.hidden);

  return (
    <>
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-2 nav:items-center">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1>{t("title")}</h1>
          <p className="max-w-[560px] text-[19px] leading-[1.55] text-ink-soft">
            {t("text")}
          </p>
          <a href={`#${STARTER_FORM_ID}`} className="btn btn-primary mt-2">
            {t("cta")}
          </a>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden bg-sand">
          <Image
            src="/projects/kitchen.jpg"
            alt={t("photoAlt")}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 590px"
            className="object-cover"
          />
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex flex-col gap-10">
          <h2>{t("howTitle")}</h2>
          <ol className="grid gap-x-8 gap-y-10 nav:grid-cols-3">
            {STEPS.map((step, i) => (
              <li
                key={step}
                className="flex flex-col gap-3 border-t-4 border-brand pt-5"
              >
                <Label>{t("step", { number: i + 1 })}</Label>
                <h3 className="font-display text-[24px] leading-[1.15]">
                  {t(`steps.${step}.title`)}
                </h3>
                <p className="text-[17px] leading-[1.55] text-ink-soft">
                  {t(`steps.${step}.text`)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {SHOP_ENABLED && products.length > 0 && (
        <section className="section-line">
          <div className="container-page section-px section-py flex flex-col gap-10">
            <h2>{t("productsTitle")}</h2>
            <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 nav:grid-cols-3">
              {products.map((product) => (
                <ProductTile key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      <StarterListBand
        id={STARTER_FORM_ID}
        label={th("label")}
        title={th("title")}
        text={t("listText")}
        submitLabel={th("submit")}
        path="home"
      />

      <section className="container-page section-px section-py flex flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h2>{t("videosTitle")}</h2>
          <ArrowLink href="/videos">{t("videosAll")}</ArrowLink>
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 nav:grid-cols-3">
          {LONG_FORM_VIDEOS.slice(0, 4).map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </section>
    </>
  );
}
