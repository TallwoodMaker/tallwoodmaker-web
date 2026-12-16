import type { Metadata } from "next";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import LaunchWaitlistForm from "@/components/site/LaunchWaitlistForm";
import PresaleCheckoutForm from "@/components/site/PresaleCheckoutForm";
import PresaleVideo from "@/components/site/PresaleVideo";
import { connection } from "next/server";
import { AI_PRESALE } from "@/config/aiPresale";
import { AI_TOOLKIT } from "@/config/aiToolkit";
import { getAiPresale, type AiPresale } from "@/lib/aiPresale";
import { formatLongDate, formatPrice } from "@/lib/format";
import { getShopProduct } from "@/lib/shopProducts";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/ai">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.ai" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/ai",
    title: t("title"),
    description: t("description", {
      deliveryBy: formatLongDate(locale, AI_PRESALE.deliveryBy),
    }),
  });
}

/**
 * Page of the course "AI for Woodworkers".
 *
 * Normally the waitlist page: the form sends the 10 prompts by email and
 * forwards to /ai/thanks. While the founding member pre-sale is active
 * (src/lib/aiPresale.ts) it is the pre-sale page instead: video, offer,
 * then the same waitlist form.
 */
export default async function AiPage({ params }: PageProps<"/[locale]/ai">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // With the pre-sale switched off the page stays static. Switched on, it
  // is rendered per request: the places left and the end of the offer must
  // be the real ones.
  if (!AI_PRESALE.enabled) return <Ai />;
  await connection();
  const presale = await getAiPresale();
  if (!presale.active) return <Ai />;
  return <AiPresalePage locale={locale} presale={presale} />;
}

async function AiPresalePage({
  locale,
  presale,
}: {
  locale: string;
  presale: Extract<AiPresale, { active: true }>;
}) {
  const t = await getTranslations("ai");
  const tf = await getTranslations("waitlistForm");
  const price = formatPrice(locale, AI_PRESALE.priceEur);
  const deliveryBy = formatLongDate(locale, AI_PRESALE.deliveryBy);
  const toolkit = getShopProduct(AI_TOOLKIT.productId);

  return (
    <>
      <section className="container-page section-px flex max-w-[860px] flex-col gap-6 pb-8 pt-[clamp(40px,7vw,72px)]">
        <p className="self-start rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold tracking-[0.03em] text-brand">
          {t("name")}
        </p>
        <h1 className="text-[clamp(38px,5.6vw,64px)] font-bold leading-[1.03] tracking-[-0.03em]">
          {t("presale.title")}
        </h1>
        <p className="text-[18px] leading-[1.55] text-ink-soft">
          {t("presale.sub")}
        </p>
      </section>

      <section className="container-page section-px max-w-[860px] pb-[clamp(32px,5vw,56px)]">
        <PresaleVideo
          youtubeId={presale.videoYoutubeId}
          title={t("name")}
          playLabel={t("presale.videoPlay")}
          note={t("presale.videoNote")}
        />
      </section>

      <section
        id="offer"
        className="container-page section-px max-w-[860px] scroll-mt-24 pb-[clamp(40px,6vw,64px)]"
      >
        <div className="flex flex-col gap-5 rounded-[14px] border border-border bg-white p-[clamp(20px,4vw,36px)]">
          <h2 className="text-[clamp(26px,3.4vw,36px)] font-bold leading-[1.1] tracking-[-0.02em]">
            {t("presale.offerTitle")}
          </h2>
          <p className="text-[17px] leading-[1.55] text-ink-soft">
            {t("presale.offerText", { deliveryBy })}
          </p>
          <ol className="grid gap-2 sm:grid-cols-2">
            {AI_PRESALE.modules.map((module, i) => (
              <li
                key={module}
                className="flex items-baseline gap-3 text-[16px] leading-[1.45]"
              >
                <span className="font-display text-[15px] font-bold text-ink-muted">
                  {i + 1}
                </span>
                <span className="font-semibold">
                  {t(`presale.modules.${module}`)}
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-col gap-1.5">
            <p className="font-display text-[48px] font-bold leading-none">
              {price}
            </p>
            <p className="text-[15px] leading-[1.5] text-ink-muted">
              {t("presale.priceNote")}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-[16px] font-semibold leading-[1.5]">
            <p>
              {t("presale.seatsLeft", {
                left: presale.left,
                seats: AI_PRESALE.seats,
              })}
            </p>
            <p>
              {t("presale.ends", {
                endsAt: formatLongDate(locale, AI_PRESALE.endsAt),
              })}
            </p>
          </div>
          <p className="rounded-[10px] bg-sand px-4 py-3 text-[15px] leading-[1.55]">
            {t("presale.guarantee", { deliveryBy })}
          </p>
          <PresaleCheckoutForm
            priceEur={AI_PRESALE.priceEur}
            label={t("presale.cta", { price })}
          />
          {toolkit && (
            <p className="text-[14px] leading-[1.5] text-ink-muted">
              {t("presale.toolkitCode", {
                credit: formatPrice(locale, toolkit.priceEur),
              })}
            </p>
          )}
          <p className="text-[13px] leading-[1.5] text-ink-muted">
            {t.rich("presale.terms", {
              terms: (chunks) => (
                <Link href="/terms" target="_blank" className="underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
      </section>

      <section id="waitlist" className="bg-brand">
        <div className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(40px,6vw,64px)]">
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
            {t("presale.waitlistTitle")}
          </h2>
          <LaunchWaitlistForm waitlist="ai" courseName={t("name")} />
          <p className="text-[16px] font-semibold leading-[1.5]">
            {tf("perk")}
          </p>
        </div>
      </section>

      <BrandsCard />
    </>
  );
}

function BrandsCard() {
  const t = useTranslations("ai");
  const tb = useTranslations("forBrands");
  return (
    <section className="container-page section-px max-w-[860px] py-[clamp(40px,6vw,64px)]">
      <div className="flex flex-col gap-3 rounded-[14px] border border-border bg-white p-[clamp(20px,4vw,32px)]">
        <h2 className="text-[clamp(22px,2.6vw,28px)] font-bold leading-[1.1] tracking-[-0.02em]">
          {t("brands.title")}
        </h2>
        <p className="text-[16px] leading-[1.55] text-ink-soft">
          {t("brands.text")}
        </p>
        <Link
          href="/for-brands"
          className="inline-flex min-h-11 items-center self-start font-semibold text-ink underline underline-offset-4 hover:text-ink"
        >
          {tb("title")} →
        </Link>
      </div>
    </section>
  );
}

function Ai() {
  const t = useTranslations("ai");
  const tf = useTranslations("waitlistForm");
  const deliveryBy = formatLongDate(useLocale(), AI_PRESALE.deliveryBy);

  return (
    <>
      <section className="container-page section-px flex max-w-[860px] flex-col gap-6 py-[clamp(40px,7vw,72px)]">
        <p className="self-start rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold tracking-[0.03em] text-brand">
          {t("name")}
        </p>
        <h1 className="text-[clamp(38px,5.6vw,64px)] font-bold leading-[1.03] tracking-[-0.03em]">
          {t("title")}
        </h1>
        <p className="text-[18px] leading-[1.55] text-ink-soft">
          {t("sub", { deliveryBy })}
        </p>
      </section>

      <section id="waitlist" className="bg-brand">
        <div className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(40px,6vw,64px)]">
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
            {tf("title")}
          </h2>
          <LaunchWaitlistForm waitlist="ai" courseName={t("name")} />
          <p className="text-[16px] font-semibold leading-[1.5]">
            {tf("perk")}
          </p>
        </div>
      </section>

      <BrandsCard />
    </>
  );
}
