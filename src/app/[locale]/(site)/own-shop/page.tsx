import type { Metadata } from "next";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { MEBCUT_URL, SHOP_PATH_PRODUCT_IDS, SHOP_STEPS } from "@/config/paths";
import { formatPrice } from "@/lib/format";
import {
  bundleSaving,
  getShopProduct,
  type ShopProduct,
} from "@/lib/shopProducts";
import { PathProductCard } from "@/components/site/ProductCards";
import ComingCourses from "@/components/site/CourseTeaser";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/own-shop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.ownShop" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/own-shop",
    title: t("title"),
    description: t("description"),
  });
}

export default async function OwnShopPage({
  params,
}: PageProps<"/[locale]/own-shop">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OwnShop />;
}

function OwnShop() {
  const t = useTranslations("ownShop");
  const tc = useTranslations("productCard");
  const tw = useTranslations("workshop");
  const locale = useLocale();

  const products = SHOP_PATH_PRODUCT_IDS.map((id) => getShopProduct(id)).filter(
    (p): p is ShopProduct => !!p && p.available
  );

  return (
    <>
      <section>
        <div className="container-page section-px flex flex-wrap items-center gap-x-14 gap-y-10 pb-[clamp(40px,6vw,72px)] pt-[clamp(40px,7vw,72px)]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-[22px]">
            <span className="text-[15px] font-bold">
              {t("badge")}
            </span>
            <h1 className="text-[clamp(34px,4.6vw,56px)] font-bold leading-[1.03] tracking-[-0.02em]">
              {t.rich("title", {
                mark: (chunks) => <span>{chunks}</span>,
              })}
            </h1>
            <p className="max-w-[620px] text-[19px] leading-[1.55]">
              {t("text")}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-8 gap-y-2">
              <a
                href="#roadmap"
                className="inline-flex min-h-11 items-center bg-ink px-[22px] py-3 font-bold text-cream hover:text-cream"
              >
                {t("ctaSteps")}
              </a>
              <a
                href="#products"
                className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:decoration-2"
              >
                {t("ctaTools")}
              </a>
            </div>
          </div>
          <div className="relative aspect-[4/3] min-w-0 flex-[1_1_460px] overflow-hidden bg-sand">
            <Image
              src="/images/workshop/workshop-9.jpg"
              alt={t("photoAlt")}
              fill
              priority
              sizes="(max-width: 960px) 100vw, 600px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section
        id="roadmap"
        className="container-page section-px section-py flex scroll-mt-4 flex-col gap-9 border-t border-border"
      >
        <div className="flex flex-col gap-2.5">
          <div className="text-[15px] font-bold">{t("roadmapEyebrow")}</div>
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
            {t("roadmapTitle")}
          </h2>
        </div>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_STEPS.map((step, i) => {
            const number = String(i + 1).padStart(2, "0");
            const ownTool = step.key === "cutting";
            const product = step.productId
              ? getShopProduct(step.productId)
              : undefined;
            return (
              <li
                key={step.key}
                className={`flex flex-col gap-2.5 border bg-white p-6 ${
                  ownTool ? "border-ink" : "border-border"
                }`}
              >
                <span
                  className={`text-[14px] ${ownTool ? "font-bold" : "text-ink-muted"}`}
                >
                  {ownTool
                    ? t("ownToolLabel", { number })
                    : t("stepLabel", { number })}
                </span>
                <h3 className="text-[22px] font-bold">
                  {t(`steps.${step.key}.title`)}
                </h3>
                <p className="text-[15px] leading-[1.5]">
                  {t(`steps.${step.key}.text`)}
                </p>
                {ownTool && (
                  <a
                    href={MEBCUT_URL}
                    target="_blank"
                    rel="noopener"
                    className="mt-auto inline-flex min-h-11 items-center self-start text-[15px] font-bold underline underline-offset-4 hover:decoration-2"
                  >
                    {t("steps.cutting.cta")}
                  </a>
                )}
                {product?.available && (
                  <Link
                    href={`/shop/${product.id}`}
                    className="mt-auto inline-flex min-h-11 items-center self-start text-[15px] font-bold underline underline-offset-4 hover:decoration-2"
                  >
                    {product.title} · {formatPrice(locale, product.priceEur)}
                  </Link>
                )}
                {step.videoUrl && (
                  <a
                    href={step.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center self-start text-[15px] underline underline-offset-4 hover:decoration-2"
                  >
                    {t("freeVideo")}
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section id="products" className="scroll-mt-4 border-t border-border">
        <div className="container-page section-px section-py flex flex-col gap-8">
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
            {t("productsTitle")}
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const saving = bundleSaving(product);
              const featured = product.type === "bundle";
              return (
                <PathProductCard
                  key={product.id}
                  product={product}
                  featured={featured}
                  badge={
                    featured && saving !== null
                      ? tc("everything", { amount: saving })
                      : undefined
                  }
                />
              );
            })}
            <a
              href={MEBCUT_URL}
              target="_blank"
              rel="noopener"
              className="group flex flex-col gap-2.5 border border-border bg-white p-6 text-ink hover:border-ink hover:text-ink"
            >
              <span className="text-[14px] text-ink-muted">
                {t("mebcut.label")}
              </span>
              <span className="font-display text-[22px] font-bold underline underline-offset-4 group-hover:decoration-2">
                MebCut
              </span>
              <span className="text-[15px]">{t("mebcut.text")}</span>
              <span className="mt-auto pt-2 text-[17px] font-semibold">
                {t("mebcut.price")}
              </span>
            </a>
          </div>
        </div>
      </section>

      <ComingCourses courses={["ai"]} />

      <section
        id="waitlist"
        className="container-page section-px section-py scroll-mt-4 border-t border-border"
      >
        <div className="flex flex-wrap items-center gap-9 border border-border bg-white p-[clamp(24px,4vw,32px)]">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-3.5">
            <div className="text-[15px] font-bold">{tw("label")}</div>
            <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.08] tracking-[-0.02em]">
              {tw("title")}
            </h2>
            <p className="text-[17px] leading-[1.55]">
              {tw("perk")}
            </p>
          </div>
          <div className="min-w-0 flex-[1_1_380px]">
            <Link
              href="/workshop"
              className="inline-flex min-h-[52px] w-full items-center justify-center bg-ink px-6 text-center text-[17px] font-bold text-cream hover:text-cream"
            >
              {tw("form.submit")}
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page section-px pb-8">
        <Link
          href="/build-at-home"
          className="inline-flex min-h-11 items-center text-[16px] font-bold underline underline-offset-4 hover:decoration-2"
        >
          {t("switchPath")}
        </Link>
      </div>
    </>
  );
}
