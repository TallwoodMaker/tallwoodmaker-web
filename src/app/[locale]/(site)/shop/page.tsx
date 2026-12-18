import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SHOP_ENABLED } from "@/lib/config";
import { getAvailableShopProducts } from "@/lib/shopProducts";
import { getAiPresaleForPage } from "@/lib/aiPresale";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { Label } from "@/components/site/blocks";
import ShopGrid from "./ShopGrid";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.shop" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/shop",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ShopPage({ params }: PageProps<"/[locale]/shop">) {
  if (!SHOP_ENABLED) {
    notFound();
  }
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("shop");
  const th = await getTranslations("home.ai");
  const ta = await getTranslations("ai");
  const tn = await getTranslations("nav");
  const presale = await getAiPresaleForPage();

  // Only what is really on sale.
  const products = getAvailableShopProducts();

  return (
    <>
      <section className="container-page section-px flex flex-col gap-5 pb-10 pt-[clamp(40px,6vw,80px)]">
        <h1>{t("title")}</h1>
        <p className="max-w-[620px] text-[19px] leading-[1.55] text-ink-soft">
          {t("text")}
        </p>
      </section>

      <section className="container-page section-px pb-[clamp(56px,8vw,104px)]">
        <ShopGrid products={products} />
      </section>

      {/* AI Woodworker is sold on its own page; shown only while the
          pre-sale runs. */}
      {presale.active && (
        <section className="on-dark bg-ink text-white">
          <div className="container-page section-px section-py flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
            <div className="flex max-w-[680px] flex-col items-start gap-4">
              <Label className="text-brand">{tn("ai")}</Label>
              <h2 className="text-white">{ta("title")}</h2>
              <p className="text-[18px] leading-[1.55] text-on-dark-muted">
                {th("text")}
              </p>
            </div>
            <Link href="/ai" className="btn btn-yellow">
              {th("cta")}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
