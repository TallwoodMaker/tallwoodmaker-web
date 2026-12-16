import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { MetaPixelEvent } from "@/components/MetaPixel";
import { AI_PRESALE } from "@/config/aiPresale";
import { presaleConfirmation } from "@/lib/email/presaleEmail";
import { fulfillPresaleOrder, isPaidPresaleOrder } from "@/lib/presaleOrder";
import { stripe } from "@/lib/stripe";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/ai/welcome">): Promise<Metadata> {
  const { locale } = await params;
  const { subject } = await presaleConfirmation(locale as Locale);
  return pageMetadata({
    locale: locale as Locale,
    path: "/ai/welcome",
    title: subject,
    noindex: true,
  });
}

const SUPPORT_EMAIL = "tom@tallwoodmaker.com";

// A Stripe Checkout Session id; anything else is not looked up.
const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;

/**
 * Where Stripe Checkout sends a founding member after paying
 * (/ai/welcome?session_id=…): the same text as the confirmation email.
 * Only for a paid pre-sale order; without one the page doesn't exist.
 */
export default async function AiWelcomePage({
  params,
  searchParams,
}: PageProps<"/[locale]/ai/welcome">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sessionIdParam = (await searchParams).session_id;
  if (typeof sessionIdParam !== "string" || !SESSION_RE.test(sessionIdParam)) {
    notFound();
  }

  const session = await stripe.checkout.sessions
    .retrieve(sessionIdParam)
    .catch(() => null);
  if (!session) notFound();

  if (session.payment_status !== "paid") {
    const t = await getTranslations("success");
    return (
      <section className="container-page section-px py-[clamp(24px,5vw,64px)]">
        <h1 className="mb-4 text-[clamp(32px,5vw,44px)] font-bold leading-[1.1] tracking-[-0.02em]">
          {t("notConfirmedTitle")}
        </h1>
        <p className="max-w-[560px] text-[17px] leading-[1.6] text-ink-muted">
          {t.rich("notConfirmedText", {
            email: (chunks) => (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline hover:decoration-2">
                {chunks}
              </a>
            ),
          })}
        </p>
      </section>
    );
  }
  if (!isPaidPresaleOrder(session)) notFound();

  // Normally the Stripe webhook got there first and this does nothing; if
  // the webhook is late, the order is handled here. Never blocks the page:
  // on a failure the webhook's retry does it.
  try {
    await fulfillPresaleOrder(session);
  } catch (error) {
    console.error("AI pre-sale order failed on the welcome page:", error);
  }

  const confirmation = await presaleConfirmation(locale as Locale);

  return (
    <>
      {session.amount_total !== null && session.currency && (
        <MetaPixelEvent
          event="Purchase"
          params={{
            value: session.amount_total / 100,
            currency: session.currency.toUpperCase(),
            content_name: AI_PRESALE.productId,
          }}
          onceKey={session.id}
        />
      )}
      <section className="container-page section-px flex max-w-[860px] flex-col gap-5 py-[clamp(40px,7vw,72px)]">
        <h1 className="text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.08] tracking-[-0.02em]">
          {confirmation.subject}
        </h1>
        {confirmation.paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-[18px] leading-[1.55] text-ink-soft">
            {paragraph}
          </p>
        ))}
      </section>
    </>
  );
}
