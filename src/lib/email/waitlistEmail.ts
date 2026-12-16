import "server-only";
import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { localizedUrl, SITE_URL } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import type { LaunchWaitlist } from "@/config/launchWaitlists";
import { getAiPresale } from "@/lib/aiPresale";
import { formatLongDate } from "@/lib/format";
import { FROM } from "./leadEmails";
import { renderEmailHtml, renderEmailText } from "./template";

const REPLY_TO = "Tom from TallWoodMaker <tom@tallwoodmaker.com>";

let client: Resend | null = null;
function resend(): Resend {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/** Personal download link for a waitlist gift (src/app/api/waitlist-gift). */
export function waitlistGiftUrl(waitlist: LaunchWaitlist, token: string) {
  return `${SITE_URL}/api/waitlist-gift?w=${waitlist.key}&t=${encodeURIComponent(token)}`;
}

/**
 * The email after a course waitlist signup (/ai): confirmation plus, when
 * the waitlist has a gift, the button to download it. Texts live under
 * email.<key> in the messages, in the language of the page the form was on.
 * Same template, sender, unsubscribe link and List-Unsubscribe headers as
 * the other lead emails.
 */
export async function sendWaitlistEmail(
  lead: { email: string; unsubscribe_token: string },
  waitlist: LaunchWaitlist,
  locale: Locale
): Promise<boolean> {
  const t = await getTranslations({ locale, namespace: "email" });
  const tw = await getTranslations({
    locale,
    namespace: `email.${waitlist.key}`,
  });
  const token = encodeURIComponent(lead.unsubscribe_token);
  const unsubscribeUrl = `${localizedUrl(locale, "/unsubscribe")}?token=${token}`;
  const oneClickUrl = `${SITE_URL}/api/unsubscribe?token=${token}`;
  const hasGift = !!waitlist.giftStoragePath;
  // While the founding price is on sale on /ai, the AI email doesn't
  // promise a "launch price": it only says when the course arrives.
  const presaleOn =
    waitlist.key === "ai" &&
    AI_PRESALE.enabled &&
    (await getAiPresale()).active;

  const content = {
    lang: locale,
    greeting: t("greeting"),
    paragraphs: [
      tw(hasGift ? "gift" : "joined"),
      // Only the AI course's line names a date; the other one ignores it.
      tw(presaleOn ? "launchPresale" : "launch", {
        deliveryBy: formatLongDate(locale, AI_PRESALE.deliveryBy),
      }),
    ],
    button: hasGift
      ? {
          label: tw("button"),
          url: waitlistGiftUrl(waitlist, lead.unsubscribe_token),
        }
      : undefined,
    reply: t("reply"),
    signoff: t("signoff"),
    signoffRole: t("signoffRole"),
    footer: t("footer"),
    unsubscribeLabel: t("unsubscribe"),
    unsubscribeUrl,
  };

  const { error } = await resend().emails.send({
    from: FROM,
    to: lead.email,
    replyTo: REPLY_TO,
    subject: tw(hasGift ? "subjectGift" : "subjectJoined"),
    html: renderEmailHtml(content),
    text: renderEmailText(content),
    headers: {
      "List-Unsubscribe": `<${oneClickUrl}>, <mailto:tom@tallwoodmaker.com?subject=unsubscribe>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    tags: [{ name: "type", value: waitlist.source }],
  });

  if (error) {
    console.error(`Resend send failed (${waitlist.source}):`, error);
    return false;
  }
  return true;
}
