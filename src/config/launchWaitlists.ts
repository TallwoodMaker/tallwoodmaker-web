/**
 * Waitlists for the courses opening in 2027. One entry per course page.
 *
 * Each one has its own columns in `leads`, named after `key`:
 * <key>_waitlist, <key>_waitlist_at, <key>_waitlist_consent_text and
 * <key>_email_sent_at (see supabase/migrations). `key` is also the message
 * namespace of the page texts (ai.*, zero.*) and of the email (email.ai.*,
 * email.zero.*).
 */
export type LaunchWaitlist = {
  key: "ai" | "zero";
  /** leads.source of a row created by this form. */
  source: string;
  /** leads.path of a row created by this form. */
  path: string;
  /** The course page. */
  page: string;
  /**
   * The thank-you gift: a file in the private `shop-files` bucket of
   * Supabase Storage. null = nothing to send yet; the signup is then
   * confirmed by an email without a download link.
   */
  giftStoragePath: string | null;
  /** File name the gift is downloaded as. */
  giftFileName: string | null;
};

export const LAUNCH_WAITLISTS: Record<LaunchWaitlist["key"], LaunchWaitlist> = {
  ai: {
    key: "ai",
    source: "ai-waitlist",
    path: "ai",
    page: "/ai",
    giftStoragePath: "waitlist/ai-prompts.pdf",
    giftFileName: "TallWoodMaker-10-AI-prompts.pdf",
  },
  zero: {
    key: "zero",
    source: "zero-waitlist",
    path: "from-zero",
    page: "/from-zero",
    // The gift (10-pieces.pdf) isn't delivered yet. Once it is in
    // shop-files/waitlist/, set both values here and add the texts
    // email.zero.subjectGift, .gift and .button to the messages.
    giftStoragePath: null,
    giftFileName: null,
  },
};

export const GIFT_BUCKET = "shop-files";

export function getLaunchWaitlist(key: string): LaunchWaitlist | undefined {
  return Object.hasOwn(LAUNCH_WAITLISTS, key)
    ? LAUNCH_WAITLISTS[key as LaunchWaitlist["key"]]
    : undefined;
}
