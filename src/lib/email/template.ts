import "server-only";

/** Brand colors, same as the site tokens in globals.css. */
const CREAM = "#FAF9F5";
const INK = "#141413";
const BRAND = "#F2B705";
const MUTED = "#66635C";
const LINE = "#E4DFD0";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type EmailContent = {
  lang: string;
  greeting: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  /** Paragraphs that come after the button instead of before it. */
  paragraphsAfter?: string[];
  /** Small text link under the button (e.g. the English version). */
  secondaryLink?: { label: string; url: string };
  /** Plain list of links, one per line (order downloads). */
  links?: { label: string; url: string }[];
  /** Closing line above the sign-off; omitted when not set. */
  reply?: string;
  signoff: string;
  /** Small line under the name; omitted when not set. */
  signoffRole?: string;
  footer: string;
  /** Left out of transactional emails (order confirmations). */
  unsubscribeLabel?: string;
  unsubscribeUrl?: string;
};

/**
 * Simple, personal-looking email: cream background, white card, black text,
 * one yellow button. Table layout + inline styles for email clients.
 */
export function renderEmailHtml(c: EmailContent): string {
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${INK};">${escapeHtml(text)}</p>`;

  const button = c.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="background:${BRAND};border-radius:10px;">
        <a href="${escapeHtml(c.button.url)}" style="display:inline-block;padding:14px 22px;font-size:16px;font-weight:600;color:${INK};text-decoration:none;">${escapeHtml(c.button.label)}</a>
      </td></tr></table>`
    : "";

  const secondary = c.secondaryLink
    ? `<p style="margin:-12px 0 24px;font-size:14px;line-height:1.5;"><a href="${escapeHtml(c.secondaryLink.url)}" style="color:${MUTED};text-decoration:underline;">${escapeHtml(c.secondaryLink.label)}</a></p>`
    : "";

  const links = c.links?.length
    ? `<p style="margin:0 0 20px;font-size:16px;line-height:1.9;color:${INK};">${c.links
        .map(
          (link) =>
            `<a href="${escapeHtml(link.url)}" style="color:${INK};font-weight:600;text-decoration:underline;">${escapeHtml(link.label)}</a>`
        )
        .join("<br>")}</p>`
    : "";

  const after = (c.paragraphsAfter ?? []).map(p).join("\n          ");

  const role = c.signoffRole
    ? `<p style="margin:2px 0 0;font-size:14px;line-height:1.4;color:${MUTED};">${escapeHtml(c.signoffRole)}</p>`
    : "";

  const unsubscribe =
    c.unsubscribeUrl && c.unsubscribeLabel
      ? `<br>
          <a href="${escapeHtml(c.unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline;">${escapeHtml(c.unsubscribeLabel)}</a>`
      : "";

  return `<!doctype html>
<html lang="${c.lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:'Schibsted Grotesk',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr><td style="padding:0 0 20px;">
          <span style="display:inline-block;background:${BRAND};color:${INK};padding:7px 13px;font-weight:900;font-size:22px;line-height:1;letter-spacing:-0.02em;">TallWoodMaker</span>
        </td></tr>
        <tr><td style="background:#FFFFFF;border:1px solid ${LINE};border-radius:14px;padding:28px;">
          ${p(c.greeting)}
          ${c.paragraphs.map(p).join("\n          ")}
          ${button}
          ${secondary}
          ${links}
          ${after}
          ${c.reply ? p(c.reply) : ""}
          <p style="margin:24px 0 0;font-size:16px;line-height:1.4;color:${INK};font-weight:600;">${escapeHtml(c.signoff)}</p>
          ${role}
        </td></tr>
        <tr><td style="padding:20px 4px 0;font-size:13px;line-height:1.5;color:${MUTED};">
          ${escapeHtml(c.footer)}${unsubscribe}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Plain-text alternative (better deliverability, text-only clients). */
export function renderEmailText(c: EmailContent): string {
  return [
    c.greeting,
    "",
    ...c.paragraphs.flatMap((t) => [t, ""]),
    ...(c.button ? [`${c.button.label}: ${c.button.url}`, ""] : []),
    ...(c.secondaryLink
      ? [`${c.secondaryLink.label}: ${c.secondaryLink.url}`, ""]
      : []),
    ...(c.links?.length
      ? [...c.links.map((link) => `${link.label}: ${link.url}`), ""]
      : []),
    ...(c.paragraphsAfter ?? []).flatMap((t) => [t, ""]),
    ...(c.reply ? [c.reply, ""] : []),
    c.signoff,
    ...(c.signoffRole ? [c.signoffRole] : []),
    "",
    "—",
    c.footer,
    ...(c.unsubscribeUrl && c.unsubscribeLabel
      ? [`${c.unsubscribeLabel}: ${c.unsubscribeUrl}`]
      : []),
  ].join("\n");
}
