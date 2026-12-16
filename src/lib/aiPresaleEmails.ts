import "server-only";
import { createHash } from "node:crypto";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";
import { AI_PRESALE } from "@/config/aiPresale";
import { AI_PRESALE_EMAILS, type AiPresaleEmail } from "@/config/aiPresaleEmails";
import { getAiPresale } from "@/lib/aiPresale";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  hasPresaleSeriesTexts,
  sendPresaleSeriesEmail,
} from "@/lib/email/presaleSeriesEmail";

/**
 * An email is sent only by a run in the 24 hours after its `sendAt`: with
 * `sendAt` at midnight that is its own day and no other. The texts name
 * days ("ends tomorrow", "last day"), so an email that missed its day is
 * dropped instead of arriving late.
 */
const SEND_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Stop starting new sends this long into a run (the function has 300 s). */
const RUN_BUDGET_MS = 240 * 1000;

/** Pause between sends, to stay under Resend's requests-per-second limit. */
const SEND_GAP_MS = 550;

const SENDS = "ai_presale_email_sends";

export type PresaleEmailsResult = {
  /** A dry run sends and stores nothing; `left` is who would get it. */
  dryRun?: true;
  /** Why nothing was looked at, when that is the case. */
  skipped?: "no-emails" | "ended" | "presale-off" | "nothing-due";
  /**
   * Per email id that was due: sent now, failed (retried by the next run),
   * already sent earlier, and left for the next run.
   */
  emails: Record<
    string,
    { sent: number; failed: number; already: number; left: number }
  >;
  /** Entries that can't be sent as configured (bad date, no texts, …). */
  problems: string[];
};

type LeadRow = {
  email: string;
  locale: string | null;
  unsubscribe_token: string;
  ai_waitlist: boolean;
  ai_waitlist_consent_text: string | null;
  ai_presale: boolean;
  unsubscribed_at: string | null;
};

type Recipient = {
  email: string;
  unsubscribe_token: string;
  locale: Locale;
  hash: string;
};

export function recipientHash(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

/** The configured emails whose window is open at `now`, oldest first. */
function dueEmails(now: Date, problems: string[]): AiPresaleEmail[] {
  const seen = new Set<string>();
  const due: AiPresaleEmail[] = [];
  for (const email of AI_PRESALE_EMAILS) {
    if (!email.id || seen.has(email.id)) {
      problems.push(`"${email.id}": empty or repeated id, skipped`);
      continue;
    }
    seen.add(email.id);
    const sendAt = new Date(email.sendAt).getTime();
    if (Number.isNaN(sendAt)) {
      problems.push(`"${email.id}": unreadable sendAt, skipped`);
      continue;
    }
    const age = now.getTime() - sendAt;
    if (age >= 0 && age < SEND_WINDOW_MS) due.push(email);
  }
  return due.sort(
    (a, b) => new Date(a.sendAt).getTime() - new Date(b.sendAt).getTime()
  );
}

/**
 * Who gets the series: people (by email) who are on the AI waitlist with
 * the consent text they agreed to stored, have never unsubscribed, and
 * haven't bought the founding offer. A person can have several rows in
 * `leads`; one unsubscribed or paid row rules the person out.
 */
async function loadRecipients(): Promise<Recipient[]> {
  const supabase = createAdminClient();
  const rows: LeadRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("leads")
      .select(
        "email, locale, unsubscribe_token, ai_waitlist, ai_waitlist_consent_text, ai_presale, unsubscribed_at"
      )
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as LeadRow[]));
    if (data.length < PAGE) break;
  }

  const byEmail = new Map<string, LeadRow[]>();
  for (const row of rows) {
    const key = row.email.trim().toLowerCase();
    byEmail.set(key, [...(byEmail.get(key) ?? []), row]);
  }

  const recipients: Recipient[] = [];
  for (const [email, own] of byEmail) {
    if (own.some((row) => row.unsubscribed_at || row.ai_presale)) continue;
    if (!own.some((row) => row.ai_waitlist && row.ai_waitlist_consent_text)) {
      continue;
    }
    // Oldest row first: its token, and the language they first signed up in.
    const locale = own.find((row) => row.locale)?.locale;
    recipients.push({
      email,
      unsubscribe_token: own[0].unsubscribe_token,
      locale: hasLocale(routing.locales, locale)
        ? locale
        : routing.defaultLocale,
      hash: recipientHash(email),
    });
  }
  return recipients;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends the pre-sale emails that are due (daily cron,
 * /api/cron/presale-emails). Nothing goes out when the list is empty, after
 * `endsAt`, or while the pre-sale isn't on sale on /ai (switched off, sold
 * out, …): the emails point at that offer.
 *
 * Each person gets each email at most once: a row in ai_presale_email_sends
 * is claimed before the send (the primary key refuses a second claim) and
 * given back only if the send fails, so the next run tries again.
 *
 * `dryRun` sends and stores nothing and only counts who would get what.
 */
export async function sendDuePresaleEmails(
  now: Date = new Date(),
  { dryRun = false }: { dryRun?: boolean } = {}
): Promise<PresaleEmailsResult> {
  const result: PresaleEmailsResult = { emails: {}, problems: [] };
  if (dryRun) result.dryRun = true;
  if (!AI_PRESALE_EMAILS.length) return { ...result, skipped: "no-emails" };

  const endsAt = new Date(AI_PRESALE.endsAt).getTime();
  // An unreadable end date compares as NaN and also stops everything.
  const beforeEnd = () => Date.now() < endsAt && now.getTime() < endsAt;
  if (!beforeEnd()) return { ...result, skipped: "ended" };

  const due: AiPresaleEmail[] = [];
  for (const email of dueEmails(now, result.problems)) {
    if (await hasPresaleSeriesTexts(email.messageKey)) due.push(email);
    else {
      result.problems.push(
        `"${email.id}": no texts at email.presaleSeries.${email.messageKey}, skipped`
      );
    }
  }
  if (!due.length) return { ...result, skipped: "nothing-due" };

  const presale = await getAiPresale(now);
  if (!presale.active) {
    result.problems.push(`pre-sale is off (${presale.reason}), nothing sent`);
    // A dry run still shows who would get it once the pre-sale is on.
    if (!dryRun) return { ...result, skipped: "presale-off" };
  }
  const left = presale.active ? presale.left : 0;

  const supabase = createAdminClient();
  const recipients = await loadRecipients();
  const started = Date.now();

  for (const email of due) {
    const stats = { sent: 0, failed: 0, already: 0, left: 0 };
    result.emails[email.id] = stats;

    const { data: sentRows, error } = await supabase
      .from(SENDS)
      .select("recipient_hash")
      .eq("email_id", email.id)
      .limit(100000);
    if (error) throw error;
    const sent = new Set(sentRows.map((row) => row.recipient_hash));

    for (const lead of recipients) {
      if (sent.has(lead.hash)) {
        stats.already += 1;
        continue;
      }
      if (dryRun || Date.now() - started > RUN_BUDGET_MS || !beforeEnd()) {
        // Out of time (or past the end): the next run picks these up.
        stats.left += 1;
        continue;
      }

      const claim = { email_id: email.id, recipient_hash: lead.hash };
      const { error: claimError } = await supabase.from(SENDS).insert(claim);
      if (claimError) {
        // 23505: another run has this one.
        if (claimError.code === "23505") stats.already += 1;
        else {
          console.error("Pre-sale series: claim failed", claimError);
          stats.failed += 1;
        }
        continue;
      }

      const ok = await sendPresaleSeriesEmail({
        email,
        lead,
        locale: lead.locale,
        left,
        idempotencyKey: `ai-presale-series-${email.id}-${lead.hash}`.slice(0, 256),
      }).catch((sendError) => {
        console.error("Pre-sale series: send threw", sendError);
        return false;
      });
      if (ok) stats.sent += 1;
      else {
        stats.failed += 1;
        await supabase.from(SENDS).delete().match(claim);
      }
      await sleep(SEND_GAP_MS);
    }
  }
  return result;
}
