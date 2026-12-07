"use server";

import { after } from "next/server";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { isRef } from "@/config/ref";
import { getLaunchWaitlist } from "@/config/launchWaitlists";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendWaitlistEmail } from "@/lib/email/waitlistEmail";

// Same loose check as src/lib/leads.ts: the inbox is the real test.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

/** A repeat signup re-sends the gift email at most this often. */
const RESEND_INTERVAL_MS = 60 * 60 * 1000;

function optionalText(value: FormDataEntryValue | null, max: number) {
  const text = String(value ?? "").trim().slice(0, max);
  return text || null;
}

export type LaunchWaitlistState = {
  status: "idle" | "invalid" | "consent" | "error";
};

type Row = {
  id: string;
  unsubscribe_token: string;
  offer_token: string;
  joined: boolean;
};

/**
 * Waitlist signup on a course page (/ai): email + the required consent to
 * emails about that course.
 *
 * Someone already in `leads` (any source) gets <key>_waitlist = true on
 * every one of their rows and no new row; only an email that isn't in
 * `leads` yet gets a new row with the waitlist's own source. The consent
 * covers emails about this course only: it is stored in
 * <key>_waitlist_consent_text and neither sets marketing_consent (the
 * newsletter) nor lifts an earlier unsubscribe. Unsubscribing clears the
 * flag (src/lib/unsubscribe.ts), so the flag always means "asked for these
 * emails and hasn't unsubscribed since".
 *
 * Then the email with the gift goes out (again on a repeat signup, at most
 * once an hour), and the visitor is sent to the thank-you page. Without a
 * gift the signup is confirmed by email once.
 */
export async function joinLaunchWaitlist(
  _prevState: LaunchWaitlistState,
  formData: FormData
): Promise<LaunchWaitlistState> {
  const waitlist = getLaunchWaitlist(String(formData.get("waitlist") ?? ""));
  if (!waitlist) return { status: "error" };

  const rawLocale = String(formData.get("locale") ?? "");
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const thanks = `${waitlist.page}/thanks`;

  // "company" is the hidden honeypot input: real visitors never see it.
  // Pretend it worked so bots don't retry.
  if (String(formData.get("company") ?? "") !== "") {
    return redirect({ href: thanks, locale });
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { status: "invalid" };
  }
  if (formData.get("consent") !== "on") {
    return { status: "consent" };
  }

  const flag = `${waitlist.key}_waitlist`;
  const flagAt = `${waitlist.key}_waitlist_at`;
  const consentText = `${waitlist.key}_waitlist_consent_text`;
  const sentAt = `${waitlist.key}_email_sent_at`;
  const now = new Date().toISOString();
  const flagFields = {
    [flag]: true,
    [flagAt]: now,
    // The checkbox text exactly as shown, in the page language.
    [consentText]: (
      await getTranslations({ locale, namespace: "waitlistForm" })
    )("consent", {
      course: (
        await getTranslations({ locale, namespace: waitlist.key })
      )("name"),
    }),
  };

  const supabase = createAdminClient();

  /** Flags every existing row of this email; returns the oldest one. */
  const flagExisting = async (): Promise<Row | null> => {
    const { data, error } = await supabase
      .from("leads")
      .select(`id, unsubscribe_token, offer_token, ${flag}`)
      .eq("email", email)
      .order("created_at", { ascending: true });
    if (error) throw error;
    const rows = data as unknown as (Omit<Row, "joined"> &
      Record<string, boolean>)[];
    if (!rows.length) return null;

    // Keeps the date and text of the first signup on already flagged rows.
    const { error: flagError } = await supabase
      .from("leads")
      .update(flagFields)
      .eq("email", email)
      .eq(flag, false);
    if (flagError) throw flagError;
    return { ...rows[0], joined: rows.some((row) => row[flag]) };
  };

  let lead: Row;
  try {
    let existing = await flagExisting();
    if (!existing) {
      const ref = String(formData.get("ref") ?? "");
      const utm = Object.fromEntries(
        UTM_KEYS.map((key) => [key, optionalText(formData.get(key), 200)])
      );
      const { data, error } = await supabase
        .from("leads")
        .insert({
          email,
          source: waitlist.source,
          path: waitlist.path,
          locale,
          ref: isRef(ref) ? ref : null,
          ...utm,
          ...flagFields,
        })
        .select("id, unsubscribe_token, offer_token")
        .single();
      if (error) {
        // 23505: a parallel submit created the row first; flag that one.
        if (error.code !== "23505") throw error;
        existing = await flagExisting();
        if (!existing) throw error;
      } else {
        existing = { ...data, joined: false };
      }
    }
    lead = existing;

    // Claim the send with a conditional update first, so two parallel
    // submits can't both get through. With a gift: never sent, or sent more
    // than an hour ago. Without one: never sent.
    const cutoff = new Date(Date.now() - RESEND_INTERVAL_MS).toISOString();
    const claim = supabase
      .from("leads")
      .update({ [sentAt]: now })
      .eq("email", email);
    const { data: claimed, error: claimError } = await (
      waitlist.giftStoragePath
        ? claim.or(`${sentAt}.is.null,${sentAt}.lt.${cutoff}`)
        : claim.is(sentAt, null)
    ).select("id");
    if (claimError) throw claimError;

    if (claimed.length) {
      const recipient = { email, unsubscribe_token: lead.unsubscribe_token };
      after(async () => {
        if (!(await sendWaitlistEmail(recipient, waitlist, locale))) {
          // Give the slot back so the next try can send it.
          await supabase
            .from("leads")
            .update({ [sentAt]: null })
            .in(
              "id",
              claimed.map((row) => row.id)
            );
        }
      });
    }
  } catch (error) {
    console.error(`Failed to save ${waitlist.source} signup:`, error);
    return { status: "error" };
  }

  // The offer token lets the thank-you page prefill the email at checkout;
  // `new` marks a first signup (for the Meta Pixel "Lead" event).
  return redirect({
    href: {
      pathname: thanks,
      query: { l: lead.offer_token, ...(lead.joined ? {} : { new: "1" }) },
    },
    locale,
  });
}
