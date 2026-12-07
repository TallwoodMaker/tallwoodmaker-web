import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { SITE_URL } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AI_TOOLKIT, toolkitCreditExpiry } from "@/config/aiToolkit";
import { FROM } from "./leadEmails";
import { renderEmailHtml, renderEmailText } from "./template";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/** Download link of one file of a paid order (src/app/api/order-file). */
export function orderFileUrl(sessionId: string, productId: string, file: number) {
  return `${SITE_URL}/api/order-file?s=${encodeURIComponent(sessionId)}&p=${productId}&f=${file}`;
}

/** The last day of the credit code, written out in the email's language. */
export function formatCreditUntil(locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "Europe/Bratislava",
  }).format(toolkitCreditExpiry());
}

/**
 * Order confirmation for the AI toolkit: both download links, the buyer's
 * credit code for the course (when one was created) and the consent given
 * at checkout. A transactional email, so it has no unsubscribe link. The
 * same order is only ever sent once (Resend idempotency key).
 */
export async function sendToolkitEmail({
  email,
  sessionId,
  code,
  locale,
}: {
  email: string;
  sessionId: string;
  code: string | null;
  locale: Locale;
}): Promise<boolean> {
  const t = await getTranslations({ locale, namespace: "email" });
  const tt = await getTranslations({ locale, namespace: "email.toolkit" });

  const paragraphs = [tt("thanks")];
  if (code) {
    paragraphs.push(tt("credit", { code, date: formatCreditUntil(locale) }));
  }
  paragraphs.push(t("order.consent"));

  const content = {
    lang: locale,
    greeting: t("greeting"),
    paragraphs,
    button: {
      label: tt("buttonPrompts"),
      url: orderFileUrl(sessionId, AI_TOOLKIT.productId, 0),
    },
    secondaryLink: {
      label: tt("linkTemplate"),
      url: orderFileUrl(sessionId, AI_TOOLKIT.productId, 1),
    },
    reply: t("reply"),
    signoff: t("signoff"),
    signoffRole: t("signoffRole"),
    footer: tt("footer"),
  };

  const { error } = await resend().emails.send(
    {
      from: FROM,
      to: email,
      replyTo: REPLY_TO,
      subject: tt("subject"),
      html: renderEmailHtml(content),
      text: renderEmailText(content),
      tags: [{ name: "type", value: "ai-toolkit-order" }],
    },
    { idempotencyKey: `toolkit-order-${sessionId}` }
  );

  if (error) {
    console.error("Resend send failed (toolkit order):", error);
    return false;
  }
  return true;
}
