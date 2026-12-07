import "server-only";
import { Resend } from "resend";
import type Stripe from "stripe";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { getShopProduct, productFiles } from "@/lib/shopProducts";
import { sessionProductIds } from "@/lib/toolkitOrder";
import { FROM } from "./leadEmails";
import { renderEmailHtml, renderEmailText } from "./template";
import { orderFileUrl } from "./toolkitEmail";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/**
 * Order confirmation for a paid shop order (cart or "New subscriber price"
 * offer): a download link per file and the consent to immediate delivery
 * given at checkout. Sent by the Stripe webhook. A transactional email, so
 * it has no unsubscribe link; the same order is only ever sent once
 * (Resend idempotency key).
 *
 * Returns true when there was nothing to send (not paid, no known shop
 * product, no email address) or the email went out; false when sending
 * failed.
 */
export async function sendOrderEmail(
  session: Stripe.Checkout.Session
): Promise<boolean> {
  if (session.payment_status !== "paid") return true;
  const email = session.customer_details?.email ?? session.customer_email;
  const products = sessionProductIds(session)
    .map((id) => getShopProduct(id))
    .filter((product) => !!product);
  if (!email || products.length === 0) return true;

  const rawLocale = session.metadata?.locale ?? session.locale ?? "";
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "email" });
  const to = await getTranslations({ locale, namespace: "email.order" });

  const paragraphs = [to("thanks")];
  // Only orders placed with the consent recorded at checkout.
  if (session.metadata?.withdrawal_consent_at) paragraphs.push(to("consent"));

  const content = {
    lang: locale,
    greeting: t("greeting"),
    paragraphs,
    links: products.flatMap((product) =>
      productFiles(product).map((file, index) => ({
        label: `${product.title} (${file.fileName})`,
        url: orderFileUrl(session.id, product.id, index),
      }))
    ),
    reply: t("reply"),
    signoff: t("signoff"),
    signoffRole: t("signoffRole"),
    footer: to("footer"),
  };

  const { error } = await resend().emails.send(
    {
      from: FROM,
      to: email,
      replyTo: REPLY_TO,
      subject: to("subject"),
      html: renderEmailHtml(content),
      text: renderEmailText(content),
      tags: [{ name: "type", value: "shop-order" }],
    },
    { idempotencyKey: `shop-order-${session.id}` }
  );

  if (error) {
    console.error("Resend send failed (shop order):", error);
    return false;
  }
  return true;
}
