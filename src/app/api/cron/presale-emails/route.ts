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
 * answer only counts who would get which email right now.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await sendDuePresaleEmails(new Date(), {
      dryRun: new URL(request.url).searchParams.get("dry") === "1",
    });
    console.log("Pre-sale emails:", JSON.stringify(result));
    return Response.json(result);
  } catch (error) {
    console.error("Pre-sale emails failed:", error);
    return new Response("Pre-sale emails failed", { status: 500 });
  }
}
