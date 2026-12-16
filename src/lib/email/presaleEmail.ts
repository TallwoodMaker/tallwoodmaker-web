import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import { formatLongDate } from "@/lib/format";
import { FROM } from "./leadEmails";
import { renderEmailHtml, renderEmailText } from "./template";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/**
 * The confirmation a founding member gets: subject and the two paragraphs,
 * in `locale`. /ai/welcome shows the same texts, so both come from here.
 */
export async function presaleConfirmation(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "email.presale" });
  const course = (await getTranslations({ locale, namespace: "ai" }))("name");
  const deliveryBy = formatLongDate(locale, AI_PRESALE.deliveryBy);
  return {
    subject: t("subject", { course }),
    paragraphs: [t("thanks", { deliveryBy }), t("refund")],
    footer: t("footer", { course }),
  };
}

/**
 * Order confirmation of the founding member pre-sale. A transactional
 * email, so it has no unsubscribe link. The same order is only ever sent
 * once (Resend idempotency key).
 */
export async function sendPresaleEmail({
  email,
  sessionId,
  locale,
}: {
  email: string;
  sessionId: string;
  locale: Locale;
}): Promise<boolean> {
  const t = await getTranslations({ locale, namespace: "email" });
  const confirmation = await presaleConfirmation(locale);

  const content = {
    lang: locale,
    greeting: t("greeting"),
    paragraphs: confirmation.paragraphs,
    signoff: t("signoff"),
    signoffRole: t("signoffRole"),
    footer: confirmation.footer,
  };

  const { error } = await resend().emails.send(
    {
      from: FROM,
      to: email,
      replyTo: REPLY_TO,
      subject: confirmation.subject,
      html: renderEmailHtml(content),
      text: renderEmailText(content),
      tags: [{ name: "type", value: "ai-presale-order" }],
    },
    { idempotencyKey: `ai-presale-order-${sessionId}` }
  );

  if (error) {
    console.error("Resend send failed (AI pre-sale order):", error);
    return false;
  }
  return true;
}
