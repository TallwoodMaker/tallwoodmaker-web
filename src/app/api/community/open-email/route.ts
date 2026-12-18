import { createHash, timingSafeEqual } from "node:crypto";
import { COMMUNITY_OPEN } from "@/lib/config";
import { sendOpenEmails } from "@/lib/community/digest";

export const maxDuration = 300;

/**
 * The one e-mail "The community is open" for the people on the
 * /community waitlist (zadanie-5, part 1). Not a cron: it is called by
 * hand once, after Tom's "OK otvor", with "Authorization: Bearer
 * $CRON_SECRET".
 *
 *   GET  ?dry=1     counts who would get it; sends nothing
 *   POST ?send=1    sends it; refused while COMMUNITY_OPEN is off, so the
 *                   e-mail can never point at a page that is still the
 *                   waitlist
 *
 * Each address gets it once, however often this is called.
 */
/** "Bearer <CRON_SECRET>", compared in constant time. */
function hasCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(
    digest(request.headers.get("authorization") ?? ""),
    digest(`Bearer ${secret}`)
  );
}

export async function GET(request: Request) {
  if (!hasCronSecret(request)) return new Response("Unauthorized", { status: 401 });
  if (new URL(request.url).searchParams.get("dry") !== "1") {
    return new Response("Use ?dry=1 to count, or POST ?send=1 to send.", { status: 400 });
  }
  try {
    return Response.json({ dryRun: true, open: COMMUNITY_OPEN, ...(await sendOpenEmails({ dryRun: true })) });
  } catch (error) {
    console.error("Open e-mail dry run failed:", error);
    return new Response("Failed", { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!hasCronSecret(request)) return new Response("Unauthorized", { status: 401 });
  if (new URL(request.url).searchParams.get("send") !== "1") {
    return new Response("Add ?send=1 to send.", { status: 400 });
  }
  if (!COMMUNITY_OPEN) {
    return new Response("COMMUNITY_OPEN is off: nothing sent.", { status: 409 });
  }
  try {
    const result = await sendOpenEmails({ dryRun: false });
    console.log("Community open e-mails:", JSON.stringify(result));
    return Response.json({ dryRun: false, ...result });
  } catch (error) {
    console.error("Open e-mails failed:", error);
    return new Response("Failed", { status: 500 });
  }
}
