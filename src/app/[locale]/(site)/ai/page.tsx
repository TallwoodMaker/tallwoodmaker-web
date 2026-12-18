import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import LaunchWaitlistForm from "@/components/site/LaunchWaitlistForm";
import PresaleCheckoutForm from "@/components/site/PresaleCheckoutForm";
import PresaleVideo from "@/components/site/PresaleVideo";
import { ArrowLink, Label } from "@/components/site/blocks";
import { AI_PRESALE } from "@/config/aiPresale";
import { AI_TOOLKIT } from "@/config/aiToolkit";
import { AI_INSTAGRAM } from "@/config/brands";
import { getAiPresaleForPage, type AiPresale } from "@/lib/aiPresale";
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

const CANT = ["build", "measure", "responsibility"] as const;

/**
 * Page of the AI Woodworker course.
 *
 * Normally the waitlist page: the form sends the 10 prompts by email and
 * forwards to /ai/thanks. While the founding member pre-sale is active
 * (src/lib/aiPresale.ts) the black top also shows the video and the offer.
 * With the pre-sale switched off the page stays static; switched on, it is
 * rendered per request, because the places left and the end of the offer
 * must be the real ones.
 */
export default async function AiPage({ params }: PageProps<"/[locale]/ai">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const presale = await getAiPresaleForPage();

  const t = await getTranslations("ai");
  const tn = await getTranslations("nav");
  const tf = await getTranslations("footer");
  const tw = await getTranslations("waitlistForm");
  const deliveryBy = formatLongDate(locale, AI_PRESALE.deliveryBy);

  return (
    <>
      <section className="on-dark bg-ink text-white">
        <div className="container-page section-px flex flex-col gap-[clamp(32px,5vw,56px)] pb-[clamp(56px,8vw,104px)] pt-[clamp(40px,6vw,80px)]">
          <div className="flex max-w-[820px] flex-col items-start gap-5">
            <Label className="text-brand">{tn("ai")}</Label>
            <h1 className="text-white">{t("title")}</h1>
            {presale.active ? (
              <>
                <p className="font-display text-[clamp(20px,2.2vw,26px)] leading-[1.2]">
                  {t("presale.title")}
                </p>
                <p className="text-[18px] leading-[1.55] text-on-dark-muted">
                  {t("presale.sub")}
                </p>
              </>
            ) : (
              <p className="text-[18px] leading-[1.55] text-on-dark-muted">
                {t("sub", { deliveryBy })}
              </p>
            )}
          </div>
          {presale.active && (
            <PresaleOffer locale={locale} presale={presale} />
          )}
        </div>
      </section>

      <section className="container-page section-px section-py flex flex-col gap-10">
        <h2>{t("learnTitle")}</h2>
        <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 nav:grid-cols-4">
          {AI_PRESALE.modules.map((module, i) => (
            <li
              key={module}
              className="flex flex-col gap-2 border-t-2 border-ink pt-4"
            >
              <Label className="text-ink-muted">
                {String(i + 1).padStart(2, "0")}
              </Label>
              <span className="font-display text-[20px] leading-[1.2]">
                {t(`presale.modules.${module}`)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py grid gap-x-16 gap-y-8 nav:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <h2>{t("cantTitle")}</h2>
          <ul className="flex flex-col border-b border-ink">
            {CANT.map((key) => (
              <li
                key={key}
                className="border-t border-ink py-5 font-display text-[clamp(20px,2.2vw,26px)] leading-[1.25]"
              >
                {t(`cant.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="waitlist" className="scroll-mt-4 bg-brand">
        <div className="container-page section-px section-py grid gap-x-16 gap-y-8 nav:grid-cols-2 nav:items-center">
          <div className="flex flex-col items-start gap-4">
            <h2>{t("promptsTitle")}</h2>
            {/* The "launch price" line only outside the pre-sale: during
                it the founding price is on sale. */}
            {!presale.active && (
              <p className="text-[18px] leading-[1.5]">
                {tw("perk")}
              </p>
            )}
          </div>
          <LaunchWaitlistForm waitlist="ai" courseName={t("name")} />
        </div>
      </section>

      <section className="container-page section-px flex flex-wrap items-center justify-between gap-x-10 gap-y-2 py-8">
        <p className="flex min-h-11 flex-wrap items-center gap-x-2 text-[16px]">
          {t("follow")}
          <a
            href={AI_INSTAGRAM.url}
            target="_blank"
            rel="noopener"
            className="font-bold link-action"
          >
            {AI_INSTAGRAM.handle}
          </a>
        </p>
        <ArrowLink href="/for-brands">{tf("forBrands")}</ArrowLink>
      </section>
    </>
  );
}

/** Video on the left, the founding member offer in a yellow frame. */
async function PresaleOffer({
  locale,
  presale,
}: {
  locale: string;
  presale: Extract<AiPresale, { active: true }>;
}) {
  const t = await getTranslations("ai");
  const price = formatPrice(locale, AI_PRESALE.priceEur);
  const deliveryBy = formatLongDate(locale, AI_PRESALE.deliveryBy);
  const toolkit = getShopProduct(AI_TOOLKIT.productId);

  const conditions = [
    t("presale.priceNote"),
    t("presale.ends", { endsAt: formatLongDate(locale, AI_PRESALE.endsAt) }),
    t("opens", { deliveryBy }),
    t("presale.guarantee", { deliveryBy }),
  ];

  return (
    <div className="grid gap-x-10 gap-y-8 nav:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] nav:items-start">
      <PresaleVideo
        youtubeId={presale.videoYoutubeId}
        title={t("name")}
        playLabel={t("presale.videoPlay")}
        note={t("presale.videoNote")}
      />
      <div
        id="offer"
        className="flex scroll-mt-4 flex-col gap-5 border-2 border-brand p-[clamp(20px,3vw,32px)]"
      >
        <Label className="text-brand">{t("founding")}</Label>
        <p className="font-display text-[clamp(48px,6vw,72px)] leading-none">
          {price}
        </p>
        <ul className="flex flex-col border-b border-line-dark">
          {conditions.map((line) => (
            <li
              key={line}
              className="border-t border-line-dark py-3 text-[15px] leading-[1.5]"
            >
              {line}
            </li>
          ))}
        </ul>
        <PresaleCheckoutForm
          priceEur={AI_PRESALE.priceEur}
          label={t("presale.cta", { price })}
        />
        <p className="label-mono text-brand">
          {t("presale.seatsLeft", {
            left: presale.left,
            seats: AI_PRESALE.seats,
          })}
        </p>
        {toolkit && (
          <p className="text-[13px] leading-[1.5] text-on-dark-muted">
            {t("presale.toolkitCode", {
              credit: formatPrice(locale, toolkit.priceEur),
            })}
          </p>
        )}
        <p className="text-[13px] leading-[1.5] text-on-dark-muted">
          {t.rich("presale.terms", {
            terms: (chunks) => (
              <Link href="/terms" target="_blank" className="underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </div>
  );
}
