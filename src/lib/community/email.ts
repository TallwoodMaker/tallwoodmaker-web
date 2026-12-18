import "server-only";
import { Resend } from "resend";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { localizedUrl, SITE_URL } from "@/i18n/metadata";
import { routing, type Locale } from "@/i18n/routing";
import { COMMUNITY } from "@/config/community";
import { FROM } from "@/lib/email/leadEmails";
import {
  renderEmailHtml,
  renderEmailText,
  type EmailContent,
} from "@/lib/email/template";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

function asLocale(value: string | null | undefined): Locale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

/**
 * Where Tom's own notices go (daily summary, caption failures).
 * COMMUNITY_NOTIFY_EMAIL when set, otherwise the admin address.
 */
function ownerAddress(): string | null {
  return process.env.COMMUNITY_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || null;
}

async function send(args: {
  to: string;
  subject: string;
  content: EmailContent;
  tag: string;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}): Promise<boolean> {
  // For local runs: write the e-mail to the log instead of sending it.
  if (process.env.COMMUNITY_EMAIL_LOG_ONLY === "1") {
    console.log(
      `[community e-mail, not sent] to=${args.to} tag=${args.tag} subject=${args.subject}\n${renderEmailText(args.content)}`
    );
    return true;
  }
  const { error } = await resend().emails.send(
    {
      from: FROM,
      to: args.to,
      replyTo: REPLY_TO,
      subject: args.subject,
      html: renderEmailHtml(args.content),
      text: renderEmailText(args.content),
      headers: args.headers,
      tags: [{ name: "type", value: args.tag }],
    },
    args.idempotencyKey ? { idempotencyKey: args.idempotencyKey } : undefined
  );
  if (error) {
    console.error(`Resend send failed (${args.tag}):`, error);
    return false;
  }
  return true;
}

/** After the first successful payment. Transactional, no unsubscribe link. */
export async function sendCommunityWelcomeEmail(
  email: string,
  rawLocale: string,
  founding: boolean
): Promise<boolean> {
  const locale = asLocale(rawLocale);
  const t = await getTranslations({ locale, namespace: "email" });
  const tc = await getTranslations({ locale, namespace: "email.community" });
  return send({
    to: email,
    subject: tc("welcomeSubject"),
    tag: "community-welcome",
    idempotencyKey: `community-welcome-${email}`,
    content: {
      lang: locale,
      greeting: t("greeting"),
      paragraphs: [
        tc("welcomeText"),
        founding
          ? tc("welcomeFounding", { price: COMMUNITY.foundingPriceEur })
          : tc("welcomeStandard", { price: COMMUNITY.standardPriceEur }),
      ],
      button: {
        label: tc("welcomeButton"),
        url: localizedUrl(locale, "/community/feed"),
      },
      paragraphsAfter: [tc("welcomeManage")],
      reply: t("reply"),
      signoff: t("signoff"),
      signoffRole: t("signoffRole"),
      footer: tc("footerMember"),
    },
  });
}

/** To the member whose "Look at this" request Tom has answered. */
export async function sendAnswerEmail(args: {
  email: string;
  locale: string | null | undefined;
  postId: string;
  title: string;
}): Promise<boolean> {
  const locale = asLocale(args.locale);
  const t = await getTranslations({ locale, namespace: "email" });
  const tc = await getTranslations({ locale, namespace: "email.community" });
  return send({
    to: args.email,
    subject: tc("answerSubject"),
    tag: "community-answer",
    idempotencyKey: `community-answer-${args.postId}`,
    content: {
      lang: locale,
      greeting: t("greeting"),
      paragraphs: [tc("answerText", { title: args.title })],
      button: {
        label: tc("answerButton"),
        url: localizedUrl(locale, `/community/post/${args.postId}`),
      },
      signoff: t("signoff"),
      signoffRole: t("signoffRole"),
      footer: tc("footerMember"),
    },
  });
}

/**
 * "Someone commented on your post". Only for members who turned it on in
 * their profile; the e-mail says where to turn it off again.
 */
export async function sendCommentEmail(args: {
  email: string;
  locale: string | null | undefined;
  postId: string;
  title: string;
  commenter: string;
}): Promise<boolean> {
  const locale = asLocale(args.locale);
  const t = await getTranslations({ locale, namespace: "email" });
  const tc = await getTranslations({ locale, namespace: "email.community" });
  return send({
    to: args.email,
    subject: tc("commentSubject"),
    tag: "community-comment",
    content: {
      lang: locale,
      greeting: t("greeting"),
      paragraphs: [
        tc("commentText", { name: args.commenter, title: args.title }),
      ],
      button: {
        label: tc("commentButton"),
        url: localizedUrl(locale, `/community/post/${args.postId}`),
      },
      signoff: t("signoff"),
      signoffRole: t("signoffRole"),
      footer: tc("footerOptIn"),
      unsubscribeLabel: tc("footerOptInLink"),
      unsubscribeUrl: localizedUrl(locale, "/community/profile"),
    },
  });
}

/**
 * The one e-mail the waitlist asked for: "The community is open".
 * Sent only by /api/community/open-email (after "OK otvor").
 */
export async function sendCommunityOpenEmail(lead: {
  email: string;
  locale: string | null;
  unsubscribe_token: string;
}): Promise<boolean> {
  const locale = asLocale(lead.locale);
  const t = await getTranslations({ locale, namespace: "email" });
  const tc = await getTranslations({ locale, namespace: "email.community" });
  const token = encodeURIComponent(lead.unsubscribe_token);
  return send({
    to: lead.email,
    subject: tc("openSubject"),
    tag: "community-open",
    idempotencyKey: `community-open-${lead.email}`,
    headers: {
      "List-Unsubscribe": `<${SITE_URL}/api/unsubscribe?token=${token}>, <mailto:tom@tallwoodmaker.com?subject=unsubscribe>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    content: {
      lang: locale,
      greeting: t("greeting"),
      paragraphs: [
        tc("openText"),
        tc("openPrice", {
          founding: COMMUNITY.foundingPriceEur,
          seats: COMMUNITY.foundingSeats,
          standard: COMMUNITY.standardPriceEur,
        }),
      ],
      button: {
        label: tc("openButton"),
        url: localizedUrl(locale, "/community"),
      },
      reply: t("reply"),
      signoff: t("signoff"),
      signoffRole: t("signoffRole"),
      footer: t("footer"),
      unsubscribeLabel: t("unsubscribe"),
      unsubscribeUrl: `${localizedUrl(locale, "/unsubscribe")}?token=${token}`,
    },
  });
}

/** Internal notice to Tom, in Slovak (daily summary, failed captions). */
export async function sendOwnerNotice(args: {
  subject: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  tag: string;
  idempotencyKey?: string;
}): Promise<boolean> {
  const to = ownerAddress();
  if (!to) return false;
  return send({
    to,
    subject: args.subject,
    tag: args.tag,
    idempotencyKey: args.idempotencyKey,
    content: {
      lang: "sk",
      greeting: "Ahoj Tom,",
      paragraphs: args.paragraphs,
      button: args.button,
      signoff: "TallWoodMaker Community",
      footer: "Interná správa z tallwoodmaker.com.",
    },
  });
}
