import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY, type PostType, type Room } from "@/config/community";
import { signMedia } from "./media";
import { localize, shownKey, type Translatable } from "./translate";
import type {
  Author,
  Build,
  Comment,
  Media,
  Post,
  Profile,
  Shown,
  Video,
} from "./types";

/**
 * Everything the members' pages read. Reads go through the member's own
 * session, so the row level security in the database decides what comes
 * back; the service role is only used for signing file links and for the
 * few public or admin lists at the end of this file.
 */

const AUTHOR_COLUMNS = "user_id, display_name, country, room, is_tom";
const POST_SELECT = `id, author_id, type, room, title, body, lang, visibility, status, answer_body, answer_lang, answered_at, fields, revealed_at, show_public, hidden, created_at, author:community_profiles!community_posts_author_id_fkey(${AUTHOR_COLUMNS})`;
const COMMENT_SELECT = `id, post_id, parent_id, author_id, body, lang, hidden, created_at, author:community_profiles!community_comments_author_id_fkey(${AUTHOR_COLUMNS})`;
const BUILD_SELECT = `id, post_id, author_id, body, time_spent, material_cost, would_change, lang, hidden, created_at, author:community_profiles!community_builds_author_id_fkey(${AUTHOR_COLUMNS})`;
const MEDIA_SELECT =
  "id, post_id, build_id, kind, role, path, name, width, height, sort";
const VIDEO_SELECT =
  "id, post_id, purpose, status, captions_status, captions_langs, transcript, transcript_lang, duration";

/** Words only: keeps a search from breaking the filter syntax. */
function searchTerm(raw: string | undefined): string | null {
  const term = (raw ?? "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return term.length >= 2 ? term : null;
}

export type FeedFilter = {
  room?: Room;
  type?: PostType;
  q?: string;
  authorId?: string;
  page?: number;
};

export type FeedItem = {
  post: Post;
  comments: number;
  photo: Media | null;
  photos: number;
  hasVideo: boolean;
  builds: number;
};

export async function listPosts(
  filter: FeedFilter
): Promise<{ items: FeedItem[]; hasMore: boolean }> {
  const supabase = await createClient();
  const size = COMMUNITY.feedPageSize;
  const page = Math.max(1, filter.page ?? 1);
  let query = supabase
    .from("community_posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .range((page - 1) * size, page * size);
  if (filter.room) query = query.in("room", [filter.room, "both"]);
  if (filter.type) query = query.eq("type", filter.type);
  if (filter.authorId) query = query.eq("author_id", filter.authorId);
  const term = searchTerm(filter.q);
  if (term) {
    const like = `%${term}%`;
    query = query.or(
      `title.ilike.${like},body.ilike.${like},answer_body.ilike.${like}`
    );
  }
  const { data, error } = await query.returns<Post[]>();
  if (error) throw error;

  const posts = (data ?? []).slice(0, size);
  const ids = posts.map((post) => post.id);
  if (!ids.length) return { items: [], hasMore: false };

  const [comments, media, videos, builds] = await Promise.all([
    supabase.from("community_comments").select("post_id").in("post_id", ids),
    supabase
      .from("community_media")
      .select(MEDIA_SELECT)
      .in("post_id", ids)
      .is("build_id", null)
      .eq("kind", "image")
      .eq("role", "photo")
      .order("sort")
      .returns<Media[]>(),
    supabase
      .from("community_videos")
      .select("post_id")
      .in("post_id", ids)
      .eq("purpose", "post"),
    supabase.from("community_builds").select("post_id").in("post_id", ids),
  ]);

  const count = (rows: { post_id: string | null }[] | null) => {
    const counts = new Map<string, number>();
    for (const row of rows ?? []) {
      if (row.post_id) counts.set(row.post_id, (counts.get(row.post_id) ?? 0) + 1);
    }
    return counts;
  };
  const commentCounts = count(comments.data);
  const buildCounts = count(builds.data);
  const videoPosts = count(videos.data);
  const firstPhotos = new Map<string, Media>();
  const photoCounts = new Map<string, number>();
  for (const item of media.data ?? []) {
    if (!firstPhotos.has(item.post_id)) firstPhotos.set(item.post_id, item);
    photoCounts.set(item.post_id, (photoCounts.get(item.post_id) ?? 0) + 1);
  }
  const signed = await signMedia([...firstPhotos.values()]);
  const signedByPost = new Map(signed.map((item) => [item.post_id, item]));

  return {
    items: posts.map((post) => ({
      post,
      comments: commentCounts.get(post.id) ?? 0,
      photo: signedByPost.get(post.id) ?? null,
      photos: photoCounts.get(post.id) ?? 0,
      hasVideo: videoPosts.has(post.id),
      builds: buildCounts.get(post.id) ?? 0,
    })),
    hasMore: (data ?? []).length > size,
  };
}

export type PostBundle = {
  post: Post;
  comments: Comment[];
  media: Media[];
  videos: Video[];
  builds: (Build & { photos: Media[] })[];
  myGuess: number | null;
  /** All guesses (amounts only), once the job is revealed. */
  guesses: number[];
};

export async function getPost(
  id: string,
  userId: string
): Promise<PostBundle | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: post, error } = await supabase
    .from("community_posts")
    .select(POST_SELECT)
    .eq("id", id)
    .maybeSingle<Post>();
  if (error) throw error;
  if (!post) return null;

  const [comments, media, videos, builds, guess] = await Promise.all([
    supabase
      .from("community_comments")
      .select(COMMENT_SELECT)
      .eq("post_id", id)
      .order("created_at")
      .returns<Comment[]>(),
    supabase
      .from("community_media")
      .select(MEDIA_SELECT)
      .eq("post_id", id)
      .order("sort")
      .returns<Media[]>(),
    supabase
      .from("community_videos")
      .select(VIDEO_SELECT)
      .eq("post_id", id)
      .returns<Video[]>(),
    post.type === "build_of_the_month"
      ? supabase
          .from("community_builds")
          .select(BUILD_SELECT)
          .eq("post_id", id)
          .order("created_at", { ascending: false })
          .returns<Build[]>()
      : Promise.resolve({ data: [] as Build[] }),
    post.type === "price_this_job"
      ? supabase
          .from("community_guesses")
          .select("amount_eur")
          .eq("post_id", id)
          .eq("user_id", userId)
          .maybeSingle<{ amount_eur: number }>()
      : Promise.resolve({ data: null }),
  ]);

  let guesses: number[] = [];
  if (post.type === "price_this_job" && post.revealed_at) {
    const { data } = await supabase.rpc("community_guess_amounts", {
      p_post: id,
    });
    guesses = ((data as number[] | null) ?? []).map(Number);
  }

  const signed = await signMedia(media.data ?? []);
  return {
    post,
    comments: comments.data ?? [],
    media: signed.filter((item) => !item.build_id),
    videos: videos.data ?? [],
    builds: (builds.data ?? []).map((build) => ({
      ...build,
      photos: signed.filter((item) => item.build_id === build.id),
    })),
    myGuess: guess.data ? Number(guess.data.amount_eur) : null,
    guesses,
  };
}

/** The texts of a post that are translated for the reader. */
export function postTexts(post: Post): Translatable[] {
  const of = (field: string, text: string | null | undefined, lang = post.lang) =>
    ({ entity: "post", id: post.id, field, text, lang }) satisfies Translatable;
  return [
    of("title", post.title),
    of("body", post.body),
    of("answer_body", post.answer_body, post.answer_lang ?? post.lang),
    of("happened", post.fields.happened),
    of("cost", post.fields.cost),
    of("today", post.fields.today),
    of("dimensions", post.fields.dimensions),
    of("material", post.fields.material),
    of("reveal_text", post.fields.reveal?.text),
  ];
}

export type Texts = (entity: string, id: string, field: string) => Shown;

/** One translation pass for a whole page. */
export async function localizePage(
  locale: string,
  parts: {
    posts?: Post[];
    comments?: Comment[];
    builds?: Build[];
    videos?: Video[];
  }
): Promise<Texts> {
  const items: Translatable[] = [
    ...(parts.posts ?? []).flatMap(postTexts),
    ...(parts.comments ?? []).map(
      (comment) =>
        ({
          entity: "comment",
          id: comment.id,
          field: "body",
          text: comment.body,
          lang: comment.lang,
        }) satisfies Translatable
    ),
    ...(parts.builds ?? []).flatMap((build) =>
      (["body", "time_spent", "material_cost", "would_change"] as const).map(
        (field) =>
          ({
            entity: "build",
            id: build.id,
            field,
            text: build[field],
            lang: build.lang,
          }) satisfies Translatable
      )
    ),
    ...(parts.videos ?? []).map(
      (video) =>
        ({
          entity: "video",
          id: video.id,
          field: "transcript",
          text: video.transcript,
          lang: video.transcript_lang,
        }) satisfies Translatable
    ),
  ];
  const shown = await localize(items, locale);
  return (entity, id, field) =>
    shown.get(shownKey(entity, id, field)) ?? { text: "" };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("community_profiles")
    .select(`${AUTHOR_COLUMNS}, created_at`)
    .eq("user_id", userId)
    .maybeSingle<Profile>();
  return data ?? null;
}

export type PartnerCode = {
  id: string;
  partner: string;
  description: string;
  code: string;
  url: string | null;
  active: boolean;
  sort: number;
};

export async function listPartnerCodes(): Promise<PartnerCode[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("community_partner_codes")
    .select("id, partner, description, code, url, active, sort")
    .order("sort")
    .returns<PartnerCode[]>();
  return data ?? [];
}

/** How many "Look at this" requests a member may still send this month. */
export async function lookAtThisLeft(userId: string): Promise<number> {
  const admin = createAdminClient();
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const [{ data: setting }, { count }] = await Promise.all([
    admin
      .from("community_settings")
      .select("value")
      .eq("key", "look_at_this_per_month")
      .maybeSingle<{ value: number }>(),
    // From the usage log, so a deleted request still counts for its month.
    admin
      .from("community_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("kind", "look")
      .gte("created_at", start.toISOString()),
  ]);
  const limit = Number(setting?.value ?? COMMUNITY.lookAtThisPerMonth);
  return Math.max(0, (Number.isFinite(limit) ? limit : 1) - (count ?? 0));
}

// --- Public page -------------------------------------------------------------

export type PublicPost = {
  id: string;
  type: PostType;
  title: string;
  body: string;
  lang: string;
  created_at: string;
  author: Pick<Author, "display_name" | "is_tom"> | null;
};

/**
 * The two or three posts Tom marked "show on public page". Read with the
 * service role because visitors have no session; only these columns ever
 * leave the members' area.
 */
export async function listPublicPosts(): Promise<PublicPost[]> {
  const { data, error } = await createAdminClient()
    .from("community_posts")
    .select(
      "id, type, title, body, lang, created_at, author:community_profiles!community_posts_author_id_fkey(display_name, is_tom)"
    )
    .eq("show_public", true)
    .eq("hidden", false)
    .eq("visibility", "members")
    .order("created_at", { ascending: false })
    .limit(3)
    .returns<PublicPost[]>();
  if (error) {
    console.error("Reading public community posts failed:", error);
    return [];
  }
  return data ?? [];
}
