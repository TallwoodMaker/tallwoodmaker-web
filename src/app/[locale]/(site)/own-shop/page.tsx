import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { SHOP_ENABLED } from "@/lib/config";
import { MEBCUT_URL } from "@/config/paths";
import { formatPrice } from "@/lib/format";
import { getShopProduct } from "@/lib/shopProducts";
import LaunchWaitlistForm from "@/components/site/LaunchWaitlistForm";
import { Label, PhotoSlot } from "@/components/site/blocks";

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

const STEPS_ID = "steps";

/** One of the three steps: big number on a yellow square, text, button. */
function Step({
  number,
  label,
  title,
  text,
  children,
}: {
  number: number;
  label: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <li className="grid gap-x-10 gap-y-5 border-t border-ink py-[clamp(32px,5vw,56px)] sm:grid-cols-[auto_minmax(0,1fr)] nav:grid-cols-[auto_minmax(0,1fr)_auto] nav:items-center">
      <span
        aria-hidden="true"
        className="flex h-[clamp(72px,9vw,112px)] w-[clamp(72px,9vw,112px)] items-center justify-center bg-brand font-display text-[clamp(40px,5vw,64px)] leading-none"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-col items-start gap-3">
        <Label>{label}</Label>
        <h3 className="font-display text-[clamp(24px,2.8vw,34px)] leading-[1.1]">
          <span className="sr-only">{number}. </span>
          {title}
        </h3>
        <p className="max-w-[620px] text-[17px] leading-[1.55] text-ink-soft">
          {text}
        </p>
      </div>
      <div className="sm:col-start-2 nav:col-start-3">{children}</div>
    </li>
  );
}

function OwnShop() {
  const t = useTranslations("ownShop");
  const ta = useTranslations("ai");
  const tp = useTranslations("productTypes");
  const locale = useLocale();

  const ebook = getShopProduct("ebook-zero-to-first-client");
  const showEbook = SHOP_ENABLED && !!ebook && ebook.available && !ebook.hidden;

  return (
    <>
      {/* No photo of an installation at a client's in the repository yet,
          so a plain grey area. */}
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-2 nav:items-center">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1>{t("title")}</h1>
          <p className="max-w-[560px] text-[19px] leading-[1.55] text-ink-soft">
            {t("text")}
          </p>
          <a href={`#${STEPS_ID}`} className="btn btn-primary mt-2">
            {t("cta")}
          </a>
        </div>
        <PhotoSlot className="aspect-[4/3]" />
      </section>

      <section id={STEPS_ID} className="section-line scroll-mt-4">
        <div className="container-page section-px pt-[clamp(48px,7vw,88px)]">
          <h2 className="pb-[clamp(28px,4vw,48px)]">{t("stepsTitle")}</h2>
          <ol className="flex flex-col">
            {/* No price or date for the workshop in the code, so none here. */}
            <Step
              number={1}
              label={t("steps.pricing.label")}
              title={t("steps.pricing.title")}
              text={t("steps.pricing.text")}
            >
              <Link href="/workshop" className="btn btn-secondary">
                {t("steps.pricing.cta")}
              </Link>
            </Step>
            <Step
              number={2}
              label={t("steps.mebcut.label")}
              title={t("steps.mebcut.title")}
              text={t("steps.mebcut.text")}
            >
              <a
                href={MEBCUT_URL}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary"
              >
                {t("steps.mebcut.cta")}
              </a>
            </Step>
            <Step
              number={3}
              label={t("steps.ai.label")}
              title={t("steps.ai.title")}
              text={t("steps.ai.text")}
            >
              <Link href="/ai" className="btn btn-primary">
                {t("steps.ai.cta")}
              </Link>
            </Step>
          </ol>
        </div>
      </section>

      {showEbook && ebook && (
        <section className="section-line">
          <div className="container-page section-px section-py grid gap-x-16 gap-y-10 nav:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] nav:items-center">
            <div className="flex min-w-0 flex-col items-start gap-5">
              <Label>{t("starter.label")}</Label>
              <h2>{ebook.title}</h2>
              <p className="max-w-[600px] text-[18px] leading-[1.55] text-ink-soft">
                {t("starter.text")}
              </p>
              <Link href={`/shop/${ebook.id}`} className="btn btn-yellow mt-2">
                {t("starter.cta", {
                  price: formatPrice(locale, ebook.priceEur),
                })}
              </Link>
            </div>
            {ebook.imageUrl && (
              <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                <Image
                  src={ebook.imageUrl}
                  alt={`${tp(ebook.type)}: ${ebook.title}`}
                  fill
                  sizes="(max-width: 900px) 100vw, 480px"
                  className="object-contain p-6"
                />
              </div>
            )}
          </div>
        </section>
      )}

      <section className="bg-brand">
        <div className="container-page section-px section-py grid gap-x-16 gap-y-8 nav:grid-cols-2 nav:items-center">
          <div className="flex flex-col items-start gap-4">
            <Label>{t("prompts.label")}</Label>
            <h2>{t("prompts.title")}</h2>
            <p className="text-[18px] leading-[1.5]">{t("prompts.text")}</p>
          </div>
          <LaunchWaitlistForm
            waitlist="ai"
            courseName={ta("name")}
            submitLabel={t("prompts.submit")}
          />
        </div>
      </section>
    </>
  );
}
