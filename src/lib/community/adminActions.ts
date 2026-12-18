"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY, isPostType, type PostType } from "@/config/community";
import { getAdmin } from "./access";
import { cancelCommunitySubscription } from "./billing";
import { sendAnswerEmail } from "./email";
import { attachUploads, removeMediaFiles } from "./media";
import type { Media, PostFields, Video } from "./types";
import {
  advanceVideo,
  createVideoUpload,
  deleteVideo,
  resignVideoUpload,
  retryCaptions,
  videoConfigured,
  type UploadCredentials,
} from "./video";

/**
 * Everything Tom does in /admin/community. Each action checks again that
 * the caller is the owner (ADMIN_EMAIL): an action is a public endpoint,
 * whatever page it is called from.
 */

export type AdminResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const no = (error: string) => ({ ok: false as const, error });
const refresh = () => {
  revalidatePath("/[locale]/community", "layout");
  revalidatePath("/[locale]/admin/community", "layout");
};
const clean = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);
/** Tom writes in Slovak. */
const TOM_LANG = "sk";

function euros(value: unknown): number | null {
  const amount = Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(amount) && Math.abs(amount) < 10_000_000
    ? Math.round(amount * 100) / 100
    : null;
}

type Upload = { path: string; name?: string };

async function attach(
  userId: string,
  postId: string,
  uploads: Upload[] | undefined,
  role: Media["role"]
) {
  if (!uploads?.length) return;
  await attachUploads({
    userId,
    postId,
    paths: uploads.map((upload) => upload.path),
    names: uploads.map((upload) => upload.name),
    role,
    allowPdf: true,
  });
}

async function linkVideo(
  videoId: string | undefined,
  postId: string,
  purpose: Video["purpose"]
) {
  if (!videoId) return;
  const admin = createAdminClient();
  // One video per purpose: a new one replaces the old.
  const { data: old } = await admin
    .from("community_videos")
    .select("id")
    .eq("post_id", postId)
    .eq("purpose", purpose)
    .neq("id", videoId);
  for (const video of old ?? []) {
    await deleteVideo(video.id);
    await admin.from("community_videos").delete().eq("id", video.id);
  }
  const { data: linked, error } = await admin
    .from("community_videos")
    .update({ post_id: postId, purpose })
    .eq("id", videoId)
    .select("id");
  if (error) throw error;
  if (!linked?.length) throw new Error(`Video ${videoId} is not known`);
  // Only a status check; the webhook and the daily run do the same later.
  await advanceVideo(videoId).catch((advanceError) =>
    console.error(`Advancing video ${videoId} failed:`, advanceError)
  );
}

// --- Video upload ---------------------------------------------------------------

export async function startVideoUpload(input: {
  title: string;
  purpose: Video["purpose"];
}): Promise<AdminResult<{ upload: UploadCredentials }>> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!videoConfigured()) {
    return no("Video hosting is not set up yet (BUNNY_STREAM_* keys are missing).");
  }
  try {
    const upload = await createVideoUpload({
      title: clean(input.title, 120),
      userId: tom.user.id,
      purpose: input.purpose,
    });
    return { ok: true, upload };
  } catch (error) {
    console.error("Starting video upload failed:", error);
    return no("Could not start the upload. Try again.");
  }
}

/** Fresh upload signature for a video whose upload is being resumed. */
export async function resumeVideoUpload(
  videoId: string
): Promise<AdminResult<{ upload: UploadCredentials }>> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  const { data } = await createAdminClient()
    .from("community_videos")
    .select("id, status, post_id")
    .eq("id", videoId)
    .maybeSingle<{ id: string; status: string; post_id: string | null }>();
  if (!data || data.status !== "uploading" || data.post_id) return no("gone");
  return { ok: true, upload: resignVideoUpload(videoId) };
}

/** The browser reports that the upload reached Bunny. */
export async function finishVideoUpload(videoId: string): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  await createAdminClient()
    .from("community_videos")
    .update({ status: "processing" })
    .eq("id", videoId)
    .eq("status", "uploading");
  return { ok: true };
}

export async function retryVideoCaptions(videoId: string): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  await retryCaptions(videoId);
  refresh();
  return { ok: true };
}

/** "Check now": asks Bunny where the video is and moves it along. */
export async function refreshVideo(videoId: string): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  await advanceVideo(videoId);
  refresh();
  return { ok: true };
}

// --- Posts ------------------------------------------------------------------------

export type AdminPostInput = {
  type: PostType;
  room: "home" | "shop" | "both";
  title: string;
  body: string;
  videoId?: string;
  photos?: Upload[];
  plan?: Upload[];
  cutlist?: Upload[];
  // What went wrong
  happened?: string;
  cost?: string;
  today?: string;
  // Build of the month
  month?: string;
  deadline?: string;
  // Price this job
  dimensions?: string;
  material?: string;
  country?: string;
};

function fieldsFor(input: AdminPostInput): PostFields | string {
  if (input.type === "what_went_wrong") {
    const fields = {
      happened: clean(input.happened, 4000),
      cost: clean(input.cost, 2000),
      today: clean(input.today, 4000),
    };
    if (!fields.happened || !fields.cost || !fields.today) {
      return "Fill in all three fields: what happened, what it cost, what you do differently today.";
    }
    return fields;
  }
  if (input.type === "build_of_the_month") {
    const month = clean(input.month, 7);
    const deadline = clean(input.deadline, 10);
    if (!/^\d{4}-\d{2}$/.test(month)) return "Pick the month.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return "Pick the deadline.";
    return { month, deadline };
  }
  if (input.type === "price_this_job") {
    const fields = {
      dimensions: clean(input.dimensions, 500),
      material: clean(input.material, 500),
      country: clean(input.country, 60),
    };
    if (!fields.dimensions || !fields.material || !fields.country) {
      return "Fill in dimensions, material and country.";
    }
    return fields;
  }
  return {};
}

/** "New post": any type, with that type's fields. */
export async function createAdminPost(
  input: AdminPostInput
): Promise<AdminResult<{ id: string }>> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  const title = clean(input.title, 160);
  const body = clean(input.body, 12000);
  if (!isPostType(input.type)) return no("Pick a type.");
  if (!["home", "shop", "both"].includes(input.room)) return no("Pick a room.");
  if (title.length < 3) return no("Add a title.");
  const fields = fieldsFor(input);
  if (typeof fields === "string") return no(fields);
  if (input.type === "from_the_job" && !input.videoId) {
    return no("Add the video first and wait for the upload to finish.");
  }
  const photos = (input.photos ?? []).slice(0, COMMUNITY.maxPhotos);

  const admin = createAdminClient();
  let createdId: string | null = null;
  try {
    const { data: post, error } = await admin
      .from("community_posts")
      .insert({
        author_id: tom.user.id,
        type: input.type,
        room: input.room,
        title,
        body,
        lang: TOM_LANG,
        lang_detected: true,
        status: input.type === "look_at_this" ? "waiting" : null,
        fields,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    createdId = post.id;
    await attach(tom.user.id, post.id, photos, "photo");
    await attach(tom.user.id, post.id, input.plan?.slice(0, 1), "plan");
    await attach(tom.user.id, post.id, input.cutlist?.slice(0, 1), "cutlist");
    await linkVideo(input.videoId, post.id, "post");
    refresh();
    return { ok: true, id: post.id };
  } catch (error) {
    console.error("Creating admin post failed:", error);
    // Take the half-made post back, so the message below is true and a
    // second try doesn't make a duplicate. The uploaded video is kept.
    if (createdId) {
      await admin.from("community_videos").update({ post_id: null }).eq("post_id", createdId);
      const { data: media } = await admin.from("community_media").select("path").eq("post_id", createdId);
      await removeMediaFiles((media ?? []).map((item) => item.path));
      await admin.from("community_posts").delete().eq("id", createdId);
    }
    return no("Saving failed. Nothing was published; try again.");
  }
}

/** Fix a typo, move the deadline, add the plan or the video later. */
export async function updateAdminPost(input: {
  id: string;
  title: string;
  body: string;
  room: "home" | "shop" | "both";
  deadline?: string;
  videoId?: string;
  photos?: Upload[];
  plan?: Upload[];
  cutlist?: Upload[];
}): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(input.id)) return no("Unknown post.");
  const admin = createAdminClient();
  const { data: post } = await admin
    .from("community_posts")
    .select("id, author_id, fields")
    .eq("id", input.id)
    .maybeSingle<{ id: string; author_id: string; fields: PostFields }>();
  if (!post) return no("Unknown post.");
  if (post.author_id !== tom.user.id) return no("Only your own posts can be edited.");
  const title = clean(input.title, 160);
  if (title.length < 3) return no("Add a title.");
  const fields = { ...post.fields };
  if (input.deadline && /^\d{4}-\d{2}-\d{2}$/.test(input.deadline)) {
    fields.deadline = input.deadline;
  }
  try {
    const { error } = await admin
      .from("community_posts")
      .update({
        title,
        body: clean(input.body, 12000),
        room: ["home", "shop", "both"].includes(input.room) ? input.room : "both",
        fields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);
    if (error) throw error;
    await attach(tom.user.id, input.id, input.photos, "photo");
    for (const role of ["plan", "cutlist"] as const) {
      const files = input[role]?.slice(0, 1);
      if (!files?.length) continue;
      const { data: old } = await admin
        .from("community_media")
        .select("id, path")
        .eq("post_id", input.id)
        .eq("role", role);
      await attach(tom.user.id, input.id, files, role);
      if (old?.length) {
        await removeMediaFiles(old.map((item) => item.path));
        await admin.from("community_media").delete().in("id", old.map((item) => item.id));
      }
    }
    await linkVideo(input.videoId, input.id, "post");
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Updating admin post failed:", error);
    return no("Saving failed. Try again.");
  }
}

/** Tom's answer to a "Look at this" request; the member gets an e-mail. */
export async function answerLookAtThis(input: {
  postId: string;
  body: string;
  videoId?: string;
  files?: Upload[];
}): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(input.postId)) return no("Unknown request.");
  const body = clean(input.body, 12000);
  if (!body && !input.videoId) return no("Write an answer or add a video.");
  const admin = createAdminClient();
  const { data: post } = await admin
    .from("community_posts")
    .select("id, type, title, author_id, status")
    .eq("id", input.postId)
    .maybeSingle<{
      id: string;
      type: string;
      title: string;
      author_id: string;
      status: string | null;
    }>();
  if (!post || post.type !== "look_at_this") return no("Unknown request.");
  try {
    const { error } = await admin
      .from("community_posts")
      .update({
        answer_body: body,
        answer_lang: TOM_LANG,
        status: "answered",
        answered_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id);
    if (error) throw error;
    await attach(tom.user.id, post.id, input.files, "answer");
    await linkVideo(input.videoId, post.id, "answer");

    // Only the first answer writes to the member; a later edit stays quiet.
    if (post.status !== "answered" && post.author_id !== tom.user.id) {
      const [{ data: membership }, { data: profile }] = await Promise.all([
        admin
          .from("community_memberships")
          .select("email, blocked")
          .eq("user_id", post.author_id)
          .maybeSingle<{ email: string; blocked: boolean }>(),
        admin
          .from("community_profiles")
          .select("locale")
          .eq("user_id", post.author_id)
          .maybeSingle<{ locale: string | null }>(),
      ]);
      if (membership?.email && !membership.blocked) {
        await sendAnswerEmail({
          email: membership.email,
          locale: profile?.locale,
          postId: post.id,
          title: post.title,
        });
      }
    }
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Answering request failed:", error);
    return no("Saving failed. Try again.");
  }
}

/** Price this job: publishes the three numbers and closes the guessing. */
export async function revealPrice(input: {
  postId: string;
  cost: string;
  asked: string;
  left: string;
  text: string;
  videoId?: string;
  photos?: Upload[];
}): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(input.postId)) return no("Unknown post.");
  const cost = euros(input.cost);
  const asked = euros(input.asked);
  const left = euros(input.left);
  if (cost === null || asked === null || left === null || asked <= 0) {
    return no("Enter all three numbers in euros.");
  }
  const text = clean(input.text, 12000);
  if (!text && !input.videoId) return no("Add a short text or a video with the reveal.");
  const admin = createAdminClient();
  const { data: post } = await admin
    .from("community_posts")
    .select("id, type, fields, revealed_at")
    .eq("id", input.postId)
    .maybeSingle<{
      id: string;
      type: string;
      fields: PostFields;
      revealed_at: string | null;
    }>();
  if (!post || post.type !== "price_this_job") return no("Unknown post.");
  try {
    const { error } = await admin
      .from("community_posts")
      .update({
        fields: {
          ...post.fields,
          reveal: { cost_eur: cost, asked_eur: asked, left_eur: left, text },
        },
        revealed_at: post.revealed_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id);
    if (error) throw error;
    await attach(tom.user.id, post.id, input.photos, "reveal");
    await linkVideo(input.videoId, post.id, "reveal");
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Reveal failed:", error);
    return no("Saving failed. Try again.");
  }
}

/** "Show on public page": at most three posts are shown there. */
export async function setShowPublic(id: string, value: boolean): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(id)) return no("Unknown post.");
  const admin = createAdminClient();
  if (value) {
    const { data: post } = await admin
      .from("community_posts")
      .select("visibility")
      .eq("id", id)
      .maybeSingle<{ visibility: string }>();
    if (post?.visibility === "private") {
      return no("A private request can't be shown on the public page.");
    }
  }
  const { error } = await admin
    .from("community_posts")
    .update({ show_public: value })
    .eq("id", id);
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}

// --- Moderation -----------------------------------------------------------------

const TABLE = {
  post: "community_posts",
  comment: "community_comments",
  build: "community_builds",
} as const;

export async function setHidden(
  kind: keyof typeof TABLE,
  id: string,
  hidden: boolean
): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(id) || !(kind in TABLE)) return no("Unknown item.");
  const admin = createAdminClient();
  const { error } = await admin
    .from(TABLE[kind])
    .update(
      kind === "post" && hidden ? { hidden, show_public: false } : { hidden }
    )
    .eq("id", id);
  if (error) return no("Saving failed.");
  if (hidden) {
    await admin
      .from("community_reports")
      .update({ resolved_at: new Date().toISOString() })
      .eq(`${kind}_id`, id)
      .is("resolved_at", null);
  }
  refresh();
  return { ok: true };
}

/** Closes a report without touching the content. */
export async function resolveReport(id: string): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(id)) return no("Unknown report.");
  const { error } = await createAdminClient()
    .from("community_reports")
    .update({ resolved_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}

/**
 * Blocks a member: no more access, and the subscription ends now so they
 * are not charged for something they can't use. Unblocking gives the
 * access back only after they subscribe again.
 */
export async function setBlocked(userId: string, blocked: boolean): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(userId) || userId === tom.user.id) return no("Unknown member.");
  const admin = createAdminClient();
  const { data: membership } = await admin
    .from("community_memberships")
    .select("user_id, role, stripe_subscription_id, subscription_status")
    .eq("user_id", userId)
    .maybeSingle<{
      user_id: string;
      role: string;
      stripe_subscription_id: string | null;
      subscription_status: string | null;
    }>();
  if (!membership || membership.role === "admin") return no("Unknown member.");
  try {
    if (
      blocked &&
      membership.stripe_subscription_id &&
      membership.subscription_status !== "canceled"
    ) {
      await cancelCommunitySubscription(membership.stripe_subscription_id);
    }
    const { error } = await admin
      .from("community_memberships")
      .update({
        blocked,
        ...(blocked ? { subscription_status: "canceled" } : {}),
      })
      .eq("user_id", userId);
    if (error) throw error;
  } catch (error) {
    console.error("Blocking member failed:", error);
    return no("Saving failed. Try again.");
  }
  refresh();
  return { ok: true };
}

// --- Settings and partner codes -------------------------------------------------

export async function setLookAtThisLimit(value: number): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  const limit = Math.round(Number(value));
  if (!Number.isFinite(limit) || limit < 0 || limit > 31) return no("Enter 0 to 31.");
  const { error } = await createAdminClient()
    .from("community_settings")
    .upsert({
      key: "look_at_this_per_month",
      value: limit,
      updated_at: new Date().toISOString(),
    });
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}

export async function addPartnerCode(input: {
  partner: string;
  description: string;
  code: string;
  url: string;
}): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  const partner = clean(input.partner, 80);
  const code = clean(input.code, 60);
  const url = clean(input.url, 300);
  if (!partner || !code) return no("Partner and code are needed.");
  if (url && !/^https:\/\//.test(url)) return no("The link must start with https://");
  const { error } = await createAdminClient().from("community_partner_codes").insert({
    partner,
    code,
    description: clean(input.description, 300),
    url: url || null,
  });
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}

export async function setPartnerCodeActive(id: string, active: boolean): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(id)) return no("Unknown code.");
  const { error } = await createAdminClient()
    .from("community_partner_codes")
    .update({ active })
    .eq("id", id);
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}

export async function deletePartnerCode(id: string): Promise<AdminResult> {
  const tom = await getAdmin();
  if (!tom) return no("Not signed in as the owner.");
  if (!UUID.test(id)) return no("Unknown code.");
  const { error } = await createAdminClient()
    .from("community_partner_codes")
    .delete()
    .eq("id", id);
  if (error) return no("Saving failed.");
  refresh();
  return { ok: true };
}
