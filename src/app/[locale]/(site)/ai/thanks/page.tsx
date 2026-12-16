import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import { AI_TOOLKIT } from "@/config/aiToolkit";
import { Link } from "@/i18n/navigation";
import { getAiPresale } from "@/lib/aiPresale";
import { formatPrice } from "@/lib/format";
import { getShopProduct } from "@/lib/shopProducts";
import { toolkitPriceId } from "@/lib/toolkitOrder";
import ToolkitOfferForm from "@/components/site/ToolkitOfferForm";
import WaitlistLeadPixel from "@/components/site/WaitlistLeadPixel";
import { LAUNCH_WAITLISTS } from "@/config/launchWaitlists";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/ai/thanks">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ai.thanks" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/ai/thanks",
    title: t("metaTitle"),
    noindex: true,
  });
}

// Same shape as the leads.offer_token default (64 hex chars).
const TOKEN_RE = /^[a-f0-9]{32,128}$/;

/**
 * Where the /ai waitlist form sends people
 * (/ai/thanks?l=<offer token>&new=1): confirmation that the email with the
 * 10 prompts is on its way, and one offer, the AI toolkit. No countdown and
 * no time limit: the offer is the same whenever the page is opened.
 */
export default async function AiThanksPage({
  params,
  searchParams,
}: PageProps<"/[locale]/ai/thanks">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("ai.thanks");
  const { l, new: isNew } = await searchParams;
  const token = typeof l === "string" && TOKEN_RE.test(l) ? l : undefined;

  const product = getShopProduct(AI_TOOLKIT.productId);
  // Shown only when the toolkit is on sale and its price exists in the
  // current Stripe mode.
  const showOffer = !!product?.available && !!toolkitPriceId(product);
  const price = product ? formatPrice(locale, product.priceEur) : "";
  // The link to the founding member offer is there only while it can be
  // bought; with the pre-sale switched off the database isn't asked.
  const presaleActive = AI_PRESALE.enabled && (await getAiPresale()).active;

  return (
    <>
      {isNew === "1" && (
        <WaitlistLeadPixel source={LAUNCH_WAITLISTS.ai.source} />
      )}
      <section className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(32px,6vw,56px)]">
        <h1 className="text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.08] tracking-[-0.02em]">
          {t("title")}
        </h1>
      </section>

      {showOffer && product && (
        <section className="bg-brand">
          <div className="container-page section-px max-w-[860px] py-[clamp(32px,5vw,56px)]">
            <div className="flex flex-col gap-4 border border-border bg-white p-[clamp(24px,4vw,32px)]">
              <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
                {t("offerTitle")}
              </h2>
              <p className="text-[16px] leading-[1.55] text-ink-soft">
                {t("offerText")}
              </p>
              <p className="font-display text-[36px] font-bold leading-none">
                {price}
              </p>
              <p className="text-[16px] font-semibold leading-[1.5]">
                {t("credit", { price })}
              </p>
              <ToolkitOfferForm
                token={token}
                priceEur={product.priceEur}
                label={t("cta", { price })}
              />
              <a
                href={AI_TOOLKIT.declineUrl}
                className="inline-flex min-h-11 items-center self-start text-[15px] text-ink underline underline-offset-4 hover:decoration-2 hover:text-ink"
              >
                {t("decline")}
              </a>
              <p className="text-[13px] leading-[1.5] text-ink-muted">
                {t("smallPrint")}
              </p>
            </div>
          </div>
        </section>
      )}

      {presaleActive && (
        <section className="container-page section-px max-w-[860px] py-[clamp(24px,4vw,40px)]">
          <Link
            href="/ai"
            className="inline-flex min-h-11 items-center text-[16px] font-bold underline underline-offset-4 hover:decoration-2"
          >
            {t("presaleLink")}
          </Link>
        </section>
      )}
    </>
  );
}
