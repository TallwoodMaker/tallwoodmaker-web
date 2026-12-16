/**
 * Emails to the "AI for Woodworkers" waitlist while the founding member
 * pre-sale runs (src/config/aiPresale.ts). The daily cron
 * /api/cron/presale-emails sends each one on the first run after `sendAt`
 * (src/lib/aiPresaleEmails.ts has the rules: who gets it and when not).
 *
 * The list is empty until the texts exist. To add an email:
 *
 * 1. Add its texts to every messages/<locale>.json under
 *    email.presaleSeries.<messageKey>:
 *      "subject": one line
 *      "body":    the paragraphs, separated by an empty line ("\n\n")
 *      "button":  label of the button to /ai (optional: no key, no button)
 *    Values the texts can use: {price}, {seats}, {left} (places left, from
 *    the database at the moment of sending), {endsAt}, {deliveryBy}.
 *    A language without the texts gets the English ones.
 * 2. Add an entry below. `id` is what "already sent" is stored under: never
 *    change or reuse it once the email went out. `sendAt` is a moment with
 *    a time zone, e.g. "2026-12-28T09:00:00+01:00".
 *
 * The cron runs once a day (vercel.json, about 09:00 in Bratislava in
 * winter), so the time in `sendAt` only decides which day's run sends it.
 */
export type AiPresaleEmail = {
  id: string;
  sendAt: string;
  messageKey: string;
};

export const AI_PRESALE_EMAILS: AiPresaleEmail[] = [];
