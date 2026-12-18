import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/i18n/metadata";
import { sendOwnerNotice } from "./email";
import { MEDIA_BUCKET } from "./media";
import { advanceVideo, deleteVideo, videoConfigured } from "./video";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Housekeeping that must not depend on a webhook arriving: videos still
 * being encoded or waiting for captions are checked again, uploads that
 * were started and never attached to a post are removed after two days,
 * and expired founding-seat holds are cleared.
 */
export async function communityHousekeeping(now: Date): Promise<{
  videosChecked: number;
  orphansRemoved: number;
}> {
  const admin = createAdminClient();
  await admin
    .from("community_founding_holds")
    .delete()
    .lt("expires_at", now.toISOString());
  await sweepIncoming(now);
  if (!videoConfigured()) return { videosChecked: 0, orphansRemoved: 0 };

  const { data: open } = await admin
    .from("community_videos")
    .select("id")
    .not("post_id", "is", null)
    .gt("created_at", new Date(now.getTime() - 14 * DAY).toISOString())
    .or("status.in.(uploading,processing),captions_status.in.(none,pending,translating)")
    .limit(25);
  for (const video of open ?? []) await advanceVideo(video.id);

  const { data: orphans } = await admin
    .from("community_videos")
    .select("id")
    .is("post_id", null)
    .lt("created_at", new Date(now.getTime() - 2 * DAY).toISOString())
    .limit(25);
  for (const video of orphans ?? []) {
    await deleteVideo(video.id);
    await admin.from("community_videos").delete().eq("id", video.id);
  }
  return { videosChecked: open?.length ?? 0, orphansRemoved: orphans?.length ?? 0 };
}

/** Uploaded files that never became part of a post (form abandoned): gone after two days. */
async function sweepIncoming(now: Date) {
  try {
    const storage = createAdminClient().storage.from(MEDIA_BUCKET);
    const { data: folders } = await storage.list("incoming", { limit: 1000 });
    const cutoff = now.getTime() - 2 * DAY;
    for (const folder of folders ?? []) {
      const { data: files } = await storage.list(`incoming/${folder.name}`, { limit: 1000 });
      const old = (files ?? [])
        .filter((file) => file.created_at && new Date(file.created_at).getTime() < cutoff)
        .map((file) => `incoming/${folder.name}/${file.name}`);
      if (old.length) await storage.remove(old);
    }
  } catch (error) {
    console.error("Sweeping abandoned uploads failed:", error);
  }
}

/** Every row of a query, page by page (the API returns 1000 at most). */
async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) return rows;
  }
}

export type Digest = {
  newRequests: number;
  waitingRequests: number;
  newPosts: number;
  newComments: number;
  newBuilds: number;
  openReports: number;
  newMembers: number;
  sent: boolean;
};

/**
 * Tom's daily summary (zadanie-5, part 10): new requests, posts and
 * reports of the last 24 hours. Nothing new and nothing waiting: no
 * e-mail that day.
 */
export async function sendDailyDigest(
  now: Date,
  options: { dryRun?: boolean } = {}
): Promise<Digest> {
  const admin = createAdminClient();
  const since = new Date(now.getTime() - DAY).toISOString();
  const { data: tom } = await admin
    .from("community_profiles")
    .select("user_id")
    .eq("is_tom", true);
  const mine = (tom ?? []).map((row) => row.user_id);
  const notMine = <T extends { not: (c: string, o: string, v: string) => T }>(query: T) =>
    mine.length ? query.not("author_id", "in", `(${mine.join(",")})`) : query;
  const head = { count: "exact" as const, head: true };

  const [requests, waiting, posts, comments, builds, reports, members] = await Promise.all([
    admin
      .from("community_posts")
      .select("id", head)
      .eq("type", "look_at_this")
      .gte("created_at", since),
    admin
      .from("community_posts")
      .select("id", head)
      .eq("type", "look_at_this")
      .eq("status", "waiting"),
    notMine(
      admin
        .from("community_posts")
        .select("id", head)
        .neq("type", "look_at_this")
        .gte("created_at", since)
    ),
    notMine(admin.from("community_comments").select("id", head).gte("created_at", since)),
    admin.from("community_builds").select("id", head).gte("created_at", since),
    admin.from("community_reports").select("id", head).is("resolved_at", null),
    admin
      .from("community_memberships")
      .select("user_id", head)
      .eq("role", "member")
      .gte("created_at", since),
  ]);
  for (const result of [requests, waiting, posts, comments, builds, reports, members]) {
    if (result.error) throw result.error;
  }

  const digest: Digest = {
    newRequests: requests.count ?? 0,
    waitingRequests: waiting.count ?? 0,
    newPosts: posts.count ?? 0,
    newComments: comments.count ?? 0,
    newBuilds: builds.count ?? 0,
    openReports: reports.count ?? 0,
    newMembers: members.count ?? 0,
    sent: false,
  };
  const anything =
    digest.newRequests +
      digest.waitingRequests +
      digest.newPosts +
      digest.newComments +
      digest.newBuilds +
      digest.openReports +
      digest.newMembers >
    0;
  if (!anything || options.dryRun) return digest;

  const lines = [
    `Žiadosti „Look at this“: ${digest.newRequests} nových za 24 hodín, spolu čaká ${digest.waitingRequests}.`,
    `Nové príspevky členov: ${digest.newPosts}. Nové komentáre: ${digest.newComments}. Nové „I built it“: ${digest.newBuilds}.`,
    `Otvorené nahlásenia: ${digest.openReports}.`,
    `Noví členovia: ${digest.newMembers}.`,
  ];
  digest.sent = await sendOwnerNotice({
    subject: `Komunita: ${digest.waitingRequests} čaká, ${digest.openReports} nahlásení`,
    paragraphs: lines,
    button: { label: "Otvoriť admin komunity", url: `${SITE_URL}/admin/community` },
    tag: "community-digest",
    idempotencyKey: `community-digest-${now.toISOString().slice(0, 10)}`,
  });
  return digest;
}

/**
 * "The community is open" to the waitlist: one e-mail per address, ever.
 * Each address is written to community_open_email_sends before its
 * e-mail goes out, so a second run skips it.
 */
export async function sendOpenEmails(options: { dryRun: boolean }): Promise<{
  waiting: number;
  alreadySent: number;
  sent: number;
  failed: number;
  /** Not reached in this run (time limit): run it again. */
  remaining: number;
}> {
  const started = Date.now();
  const { sendCommunityOpenEmail } = await import("./email");
  const admin = createAdminClient();
  const leads = await allRows<{
    email: string;
    locale: string | null;
    unsubscribe_token: string;
  }>((from, to) =>
    admin
      .from("leads")
      .select("email, locale, unsubscribe_token, created_at")
      .eq("community_waitlist", true)
      .is("unsubscribed_at", null)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  // Someone with several rows is one person.
  const people = new Map<string, { email: string; locale: string | null; unsubscribe_token: string }>();
  for (const lead of leads) {
    if (!people.has(lead.email)) people.set(lead.email, lead);
  }
  const done = await allRows<{ email: string }>((from, to) =>
    admin
      .from("community_open_email_sends")
      .select("email")
      .order("email", { ascending: true })
      .range(from, to)
  );
  const already = new Set(done.map((row) => row.email));
  const todo = [...people.values()].filter((lead) => !already.has(lead.email));
  const result = {
    waiting: people.size,
    alreadySent: people.size - todo.length,
    sent: 0,
    failed: 0,
    remaining: todo.length,
  };
  if (options.dryRun) return result;

  for (const lead of todo) {
    // Stop well before the function's time limit, so nobody is left
    // claimed but unsent; the next run carries on.
    if (Date.now() - started > 230_000) break;
    result.remaining -= 1;
    const { error: claimError } = await admin
      .from("community_open_email_sends")
      .insert({ email: lead.email });
    if (claimError) continue; // another run got there first
    const ok = await sendCommunityOpenEmail(lead);
    if (ok) {
      result.sent += 1;
    } else {
      result.failed += 1;
      await admin.from("community_open_email_sends").delete().eq("email", lead.email);
    }
    // Resend allows a few requests per second.
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return result;
}
