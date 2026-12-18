"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { REF_COOKIE, isRef } from "@/config/ref";
import { CONSENT_COOKIE_NAME } from "@/lib/consent";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncResendContact } from "@/lib/email/leadEmails";

// Same loose check as src/lib/leads.ts: the inbox is the real test.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SOURCE = "community-waitlist";
const PATH = "community";

function hasAnalyticsConsent(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    return JSON.parse(decodeURIComponent(raw))?.analytics === true;
  } catch {
    return false;
  }
}

export type CommunityWaitlistState = {
  status: "idle" | "success" | "invalid" | "error";
};

/**
 * Waitlist signup on /community: an email and the same optional newsletter
 * checkbox as the starter list form.
 *
 * Someone already in `leads` (any source) gets community_waitlist = true
 * on every one of their rows and no new row, the same as the /ai waitlist;
 * only an email that isn't in `leads` yet gets a new row with source
 * 'community-waitlist'. No email goes out now: they asked for one message,
 * when the community opens. Unsubscribing clears the flag
 * (src/lib/unsubscribe.ts).
 *
 * The newsletter checkbox is recorded only on a new row; for someone
 * already in `leads` this form sets the flag and nothing else.
 */
export async function joinCommunityWaitlist(
  _prevState: CommunityWaitlistState,
  formData: FormData
): Promise<CommunityWaitlistState> {
  // "company" is the hidden honeypot input: real visitors never see it.
  // Pretend it worked so bots don't retry.
  if (String(formData.get("company") ?? "") !== "") {
    return { status: "success" };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { status: "invalid" };
  }

  const rawLocale = String(formData.get("locale") ?? "");
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const marketingConsent = formData.get("marketingConsent") === "on";
  const now = new Date().toISOString();
  const flagFields = { community_waitlist: true, community_waitlist_at: now };

  const supabase = createAdminClient();

  /** Flags every existing row of this email; false if there is none. */
  const flagExisting = async (): Promise<boolean> => {
    const { data, error } = await supabase
      .from("leads")
      .select("id")
      .eq("email", email)
      .limit(1);
    if (error) throw error;
    if (!data.length) return false;

    // Keeps the date of the first signup on already flagged rows.
    const { error: flagError } = await supabase
      .from("leads")
      .update(flagFields)
      .eq("email", email)
      .eq("community_waitlist", false);
    if (flagError) throw flagError;
    return true;
  };

  try {
    if (await flagExisting()) return { status: "success" };

    const cookieStore = await cookies();
    const ref = hasAnalyticsConsent(
      cookieStore.get(CONSENT_COOKIE_NAME)?.value
    )
      ? cookieStore.get(REF_COOKIE)?.value
      : undefined;
    const consentFields = marketingConsent
      ? {
          marketing_consent: true,
          consent_at: now,
          // The checkbox text exactly as shown, in the page language.
          consent_text: (
            await getTranslations({ locale, namespace: "leadForm" })
          )("consent"),
        }
      : {};

    const { error } = await supabase.from("leads").insert({
      email,
      source: SOURCE,
      path: PATH,
      locale,
      ref: isRef(ref) ? ref : null,
      ...consentFields,
      ...flagFields,
    });
    if (error) {
      // 23505: a parallel submit created the row first; flag that one.
      if (error.code !== "23505" || !(await flagExisting())) throw error;
    } else if (marketingConsent) {
      after(() => syncResendContact(email, false));
    }
  } catch (error) {
    console.error("Failed to save community waitlist signup:", error);
    return { status: "error" };
  }

  return { status: "success" };
}
