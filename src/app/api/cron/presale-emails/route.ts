import { sendDuePresaleEmails } from "@/lib/aiPresaleEmails";

/** Sending waits between emails; give the run room (seconds). */
export const maxDuration = 300;

/**
 * Daily Vercel cron (vercel.json): the scheduled emails of the AI course
 * pre-sale (src/config/aiPresaleEmails.ts). Same check as the other cron:
 * Vercel sends "Authorization: Bearer $CRON_SECRET", anything else is
 * rejected, and nothing runs if CRON_SECRET isn't configured.
 *
 * With "?dry=1" (and the same header) nothing is sent or stored: the
 * answer only counts who would get which email right now, or at the
 * moment given in "&at=" (e.g. at=2026-12-27T09:00:00Z).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // "at" (a moment to pretend it is) only counts in a dry run.
    const query = new URL(request.url).searchParams;
    const dryRun = query.get("dry") === "1";
    const at = dryRun ? new Date(query.get("at") ?? "") : null;
    const result = await sendDuePresaleEmails(
      at && !Number.isNaN(at.getTime()) ? at : new Date(),
      { dryRun }
    );
    console.log("Pre-sale emails:", JSON.stringify(result));
    return Response.json(result);
  } catch (error) {
    console.error("Pre-sale emails failed:", error);
    return new Response("Pre-sale emails failed", { status: 500 });
  }
}
