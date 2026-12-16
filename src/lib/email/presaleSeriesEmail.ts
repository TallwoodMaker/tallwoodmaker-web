import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { localizedUrl, SITE_URL } from "@/i18n/metadata";
import { routing, type Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import type { AiPresaleEmail } from "@/config/aiPresaleEmails";
import { formatLongDate, formatPrice } from "@/lib/format";
import { FROM } from "./leadEmails";
import { renderEmailHtml, renderEmailText } from "./template";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/** True when email.presaleSeries.<messageKey> has a subject and a body. */
export async function hasPresaleSeriesTexts(
  messageKey: string,
  locale: Locale = routing.defaultLocale
): Promise<boolean> {
  const t = await getTranslations({ locale, namespace: "email" });
  return (
    t.has(`presaleSeries.${messageKey}.subject`) &&
    t.has(`presaleSeries.${messageKey}.body`)
  );
}

/**
 * One email of the pre-sale series (src/config/aiPresaleEmails.ts) to one
 * person on the AI waitlist. A marketing email: same template, sender,
 * unsubscribe link and List-Unsubscribe headers as the waitlist email.
 * `idempotencyKey` stops Resend from sending the same one twice within a
 * day; the sends table (src/lib/aiPresaleEmails.ts) does it for good.
 */
export async function sendPresaleSeriesEmail({
  email,
  lead,
  locale: wanted,
  left,
  idempotencyKey,
}: {
  email: AiPresaleEmail;
  lead: { email: string; unsubscribe_token: string };
  locale: Locale;
  /** Places left right now, for texts that mention them. */
  left: number;
  idempotencyKey: string;
}): Promise<boolean> {
  // A language the texts weren't written in gets the English ones.
  const locale = (await hasPresaleSeriesTexts(email.messageKey, wanted))
    ? wanted
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "email" });
  const key = `presaleSeries.${email.messageKey}`;
  const values = {
    price: formatPrice(locale, AI_PRESALE.priceEur),
    seats: AI_PRESALE.seats,
    left,
    endsAt: formatLongDate(locale, AI_PRESALE.endsAt),
    deliveryBy: formatLongDate(locale, AI_PRESALE.deliveryBy),
  };

  const token = encodeURIComponent(lead.unsubscribe_token);
  const unsubscribeUrl = `${localizedUrl(locale, "/unsubscribe")}?token=${token}`;
  const oneClickUrl = `${SITE_URL}/api/unsubscribe?token=${token}`;

  const content = {
    lang: locale,
    greeting: t("greeting"),
    paragraphs: t(`${key}.body`, values)
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
    button: t.has(`${key}.button`)
      ? {
          label: t(`${key}.button`, values),
          url: `${localizedUrl(locale, "/ai")}#offer`,
        }
      : undefined,
    reply: t("reply"),
    signoff: t("signoff"),
    signoffRole: t("signoffRole"),
    footer: t("footer"),
    unsubscribeLabel: t("unsubscribe"),
    unsubscribeUrl,
  };

  const { error } = await resend().emails.send(
    {
      from: FROM,
      to: lead.email,
      replyTo: REPLY_TO,
      subject: t(`${key}.subject`, values),
      html: renderEmailHtml(content),
      text: renderEmailText(content),
      headers: {
        "List-Unsubscribe": `<${oneClickUrl}>, <mailto:tom@tallwoodmaker.com?subject=unsubscribe>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: [
        { name: "type", value: "ai-presale-series" },
        { name: "email_id", value: email.id.replace(/[^A-Za-z0-9_-]/g, "_") },
      ],
    },
    { idempotencyKey }
  );

  if (error) {
    console.error(`Resend send failed (pre-sale series ${email.id}):`, error);
    return false;
  }
  return true;
}
