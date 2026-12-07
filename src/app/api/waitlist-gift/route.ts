import { GIFT_BUCKET, getLaunchWaitlist } from "@/config/launchWaitlists";
import { SITE_URL } from "@/i18n/metadata";
import { createAdminClient } from "@/lib/supabase/admin";

// Same shape as the leads.unsubscribe_token default (64 hex chars).
const TOKEN_RE = /^[a-f0-9]{32,128}$/;

/** How long the signed Supabase Storage link stays valid. */
const SIGNED_URL_TTL_SECONDS = 10 * 60;

/**
 * Download link used in the waitlist emails:
 * /api/waitlist-gift?w=<waitlist key>&t=<lead's unsubscribe_token>.
 *
 * The gift sits in a private Storage bucket. The link in the email never
 * expires; each click checks that the token belongs to someone who was sent
 * this gift and forwards to a freshly signed, short-lived Storage link.
 * Anything else goes to the course page.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const waitlist = getLaunchWaitlist(params.get("w") ?? "");
  const token = params.get("t") ?? "";
  const forward = (location: string) =>
    new Response(null, {
      status: 302,
      headers: { Location: location, "Cache-Control": "no-store" },
    });

  if (!waitlist) return forward(SITE_URL);
  const fallback = `${SITE_URL}${waitlist.page}`;
  if (!waitlist.giftStoragePath || !TOKEN_RE.test(token)) {
    return forward(fallback);
  }

  const supabase = createAdminClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .select("id")
    .eq("unsubscribe_token", token)
    .not(`${waitlist.key}_email_sent_at`, "is", null)
    .maybeSingle();
  if (error) console.error("Waitlist gift lookup failed:", error);
  if (!lead) return forward(fallback);

  const { data: signed, error: signError } = await supabase.storage
    .from(GIFT_BUCKET)
    .createSignedUrl(waitlist.giftStoragePath, SIGNED_URL_TTL_SECONDS, {
      download: waitlist.giftFileName ?? true,
    });
  if (signError || !signed?.signedUrl) {
    console.error("Waitlist gift signing failed:", signError);
    return forward(fallback);
  }
  return forward(signed.signedUrl);
}
