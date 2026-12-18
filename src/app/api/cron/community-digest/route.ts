import { createHash, timingSafeEqual } from "node:crypto";
import { communityHousekeeping, sendDailyDigest } from "@/lib/community/digest";

export const maxDuration = 300;

/**
 * Daily Vercel cron (vercel.json) for the community: checks videos that
 * are still being processed or waiting for captions, clears leftovers,
 * and sends Tom his daily summary (new requests, posts, reports). Same
 * check as the other crons: "Authorization: Bearer $CRON_SECRET".
 *
 * With "?dry=1" nothing is sent or changed: the answer is the summary's
 * numbers.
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
  if (!hasCronSecret(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const dryRun = new URL(request.url).searchParams.get("dry") === "1";
    const now = new Date();
    const housekeeping = dryRun ? null : await communityHousekeeping(now);
    const digest = await sendDailyDigest(now, { dryRun });
    console.log("Community digest:", JSON.stringify({ housekeeping, digest }));
    return Response.json({ housekeeping, digest });
  } catch (error) {
    console.error("Community digest failed:", error);
    return new Response("Community digest failed", { status: 500 });
  }
}
