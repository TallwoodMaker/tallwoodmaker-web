/**
 * Emails to the "AI for Woodworkers" waitlist while the founding member
 * pre-sale runs (src/config/aiPresale.ts). The daily cron
 * /api/cron/presale-emails (vercel.json, about 09:00 in Bratislava in
 * winter) sends each one on the day of its `sendAt`, and only on that day
 * (src/lib/aiPresaleEmails.ts has the rules: who gets it and when not).
 * Keep `sendAt` at midnight Bratislava time of the day it should go out.
 *
 * Texts are in every messages/<locale>.json under
 * email.presaleSeries.<messageKey>:
 *   "subject": one line
 *   "body":    the paragraphs, separated by an empty line; a paragraph
 *              "[button]" is where the button goes
 *   "button":  label of the button to /ai (optional: no key, no button)
 * Values the texts can use: {course}, {price}, {seats}, {left} (places
 * left, from the database at the moment of sending), {endsAt},
 * {deliveryBy}. A language without the texts gets the English ones.
 *
 * `id` is what "already sent" is stored under: never change or reuse it
 * once the email went out.
 */
export type AiPresaleEmail = {
  id: string;
  sendAt: string;
  messageKey: string;
};

export const AI_PRESALE_EMAILS: AiPresaleEmail[] = [
  {
    id: "presale-1-ladder",
    sendAt: "2026-12-27T00:00:00+01:00",
    messageKey: "ladder",
  },
  {
    id: "presale-2-inside",
    sendAt: "2026-12-29T00:00:00+01:00",
    messageKey: "whatsInside",
  },
  {
    id: "presale-3-not-a-computer-person",
    sendAt: "2027-01-02T00:00:00+01:00",
    messageKey: "notComputerPerson",
  },
  {
    id: "presale-4-why-price",
    sendAt: "2027-01-04T00:00:00+01:00",
    messageKey: "whyPrice",
  },
  {
    id: "presale-5-ends-tomorrow",
    sendAt: "2027-01-05T00:00:00+01:00",
    messageKey: "endsTomorrow",
  },
  {
    id: "presale-6-last-day",
    sendAt: "2027-01-06T00:00:00+01:00",
    messageKey: "lastDay",
  },
];
