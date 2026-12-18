"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  COMMUNITY,
  MEMBER_POST_TYPES,
  isRoom,
  type MemberPostType,
} from "@/config/community";
import { COMMUNITY_OPEN } from "@/lib/config";
import { isAdmin } from "@/lib/admin";
import { getMember, getViewer } from "./access";
import {
  cancelCommunitySubscription,
  communityPortalUrl,
  createCommunityCheckout,
} from "./billing";
import { lookAtThisLeft } from "./data";
import { sendCommentEmail } from "./email";
import {
  attachUploads,
  createUploadSlots,
  removeMediaFiles,
  type UploadRequest,
  type UploadSlot,
} from "./media";
import { detectAndStoreLanguage } from "./translate";
import { deleteVideo } from "./video";

export type ActionError =
  | "auth"
  | "invalid"
  | "limit"
  | "limitMonth"
  | "exists"
  | "closed"
  | "error";
export type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: ActionError };

const fail = (error: ActionError) => ({ ok: false as const, error });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asLocale(value: unknown) {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

async function getOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

const dayAgo = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

type Admin = ReturnType<typeof createAdminClient>;

/**
 * How often the member did something in the last 24 hours. Counted from
 * the usage log, which keeps its rows when a post or comment is deleted,
 * so deleting never resets a limit.
 */
async function usedToday(admin: Admin, userId: string, kind: "post" | "comment") {
  const { count, error } = await admin
    .from("community_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("created_at", dayAgo());
  if (error) throw error;
  return count ?? 0;
}

async function logUsage(admin: Admin, userId: string, kinds: ("post" | "comment" | "look")[]) {
  const { error } = await admin
    .from("community_usage")
    .insert(kinds.map((kind) => ({ user_id: userId, kind })));
  if (error) console.error("Logging community usage failed:", error);
}

/** Cached translations of texts that are about to be deleted. */
async function purgeTranslations(
  admin: Admin,
  ids: { post?: string[]; comment?: string[]; build?: string[]; video?: string[] }
) {
  for (const [entity, list] of Object.entries(ids)) {
    if (!list?.length) continue;
    const { error } = await admin
      .from("community_translations")
      .delete()
      .eq("entity", entity)
      .in("entity_id", list);
    if (error) console.error("Removing translations failed:", error);
  }
}

/** Everything translated under these posts: the posts, their comments, builds and videos. */
async function purgePostTranslations(admin: Admin, postIds: string[]) {
  if (!postIds.length) return;
  const [{ data: comments }, { data: builds }, { data: videos }] = await Promise.all([
    admin.from("community_comments").select("id").in("post_id", postIds),
    admin.from("community_builds").select("id").in("post_id", postIds),
    admin.from("community_videos").select("id").in("post_id", postIds),
  ]);
  await purgeTranslations(admin, {
    post: postIds,
    comment: (comments ?? []).map((row) => row.id),
    build: (builds ?? []).map((row) => row.id),
    video: (videos ?? []).map((row) => row.id),
  });
}

// --- Sign-in and membership ---------------------------------------------------

export type MagicLinkState = {
  status: "idle" | "sent" | "error";
  message?: string;
};

/** Sign-in link for /community/join (the site's existing magic link). */
export async function sendCommunityMagicLink(
  _prev: MagicLinkState,
  formData: FormData
): Promise<MagicLinkState> {
  const t = await getTranslations();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!COMMUNITY_OPEN && !isAdmin(email)) {
    return { status: "error", message: t("subscribe.magicLink.error") };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error", message: t("leadForm.invalidEmail") };
  }
  const locale = asLocale(formData.get("locale"));
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${await getOrigin()}${prefix}/auth/confirm?next=${encodeURIComponent(`${prefix}/community/join`)}`,
    },
  });
  if (error) {
    return { status: "error", message: t("subscribe.magicLink.error") };
  }
  return { status: "sent", message: t("subscribe.magicLink.sent", { email }) };
}

/** "Join the community": to Stripe Checkout, founding price while seats last. */
export async function startCommunityCheckout(formData: FormData) {
  const locale = asLocale(formData.get("locale"));
  const viewer = await getViewer();
  if (!COMMUNITY_OPEN || !viewer.user?.email) {
    return redirect({ href: "/community/join", locale });
  }
  if (viewer.isMember) return redirect({ href: "/community/feed", locale });
  if (viewer.membership?.blocked) {
    return redirect({ href: "/community/join?error=blocked", locale });
  }
  // Terms 5.4: the member asks for immediate access and gives up the 14-day
  // withdrawal for the part already used. Required in the form; checked
  // again here because an action can be called without the form.
  if (formData.get("immediateAccessConsent") !== "true") {
    return redirect({ href: "/community/join?error=consent", locale });
  }
  const result = await createCommunityCheckout({
    userId: viewer.user.id,
    email: viewer.user.email,
    locale,
    origin: await getOrigin(),
    prefix: locale === routing.defaultLocale ? "" : `/${locale}`,
  });
  if (!result.ok) {
    return redirect({ href: `/community/join?error=${result.reason}`, locale });
  }
  // A full URL: next-intl's redirect is for paths inside the site.
  const { redirect: go } = await import("next/navigation");
  go(result.url);
}

/** "Manage membership": Stripe's customer portal (cancel, card, invoices). */
export async function openMembershipPortal(formData: FormData) {
  const locale = asLocale(formData.get("locale"));
  const viewer = await getViewer();
  const customer = viewer.membership?.stripe_customer_id;
  if (!viewer.user || !customer) {
    return redirect({ href: "/community/join", locale });
  }
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const url = await communityPortalUrl(
    customer,
    `${await getOrigin()}${prefix}/community/profile`
  );
  if (!url) return redirect({ href: "/community/profile?error=portal", locale });
  const { redirect: go } = await import("next/navigation");
  go(url);
}

export async function signOutOfCommunity(formData: FormData) {
  const locale = asLocale(formData.get("locale"));
  const supabase = await createClient();
  await supabase.auth.signOut();
  return redirect({ href: "/community", locale });
}

// --- Uploads --------------------------------------------------------------------

/** Signed upload links for the photos (and PDFs) of a post or a build. */
export async function requestUploads(
  files: UploadRequest[],
  allowPdf: boolean
): Promise<ActionResult<{ slots: UploadSlot[] }>> {
  const member = await getMember();
  if (!member) return fail("auth");
  try {
    const slots = await createUploadSlots(member.user.id, files, { allowPdf });
    if (slots === "invalid") return fail("invalid");
    return { ok: true, slots };
  } catch (error) {
    console.error("Creating upload links failed:", error);
    return fail("error");
  }
}

// --- Posts ------------------------------------------------------------------------

export async function createMemberPost(input: {
  type: MemberPostType;
  room: string;
  title: string;
  body: string;
  visibility?: "members" | "private";
  uploads: { path: string; name?: string }[];
  locale: string;
}): Promise<ActionResult<{ id: string }>> {
  const member = await getMember();
  if (!member) return fail("auth");
  const type = input.type;
  const title = String(input.title ?? "").trim();
  const body = String(input.body ?? "").trim();
  if (
    !MEMBER_POST_TYPES.includes(type) ||
    !isRoom(input.room) ||
    title.length < 3 ||
    title.length > 160 ||
    body.length > 8000 ||
    !Array.isArray(input.uploads) ||
    input.uploads.length > COMMUNITY.maxPhotos
  ) {
    return fail("invalid");
  }
  const lookAtThis = type === "look_at_this";
  if (lookAtThis && body.length < 10) return fail("invalid");

  const admin = createAdminClient();
  try {
    if (!member.isAdmin) {
      if ((await usedToday(admin, member.user.id, "post")) >= COMMUNITY.postsPerDay) {
        return fail("limit");
      }
      if (lookAtThis && (await lookAtThisLeft(member.user.id)) <= 0) {
        return fail("limitMonth");
      }
    }

    const { data: post, error } = await admin
      .from("community_posts")
      .insert({
        author_id: member.user.id,
        type,
        room: input.room,
        title,
        body,
        lang: asLocale(input.locale),
        visibility:
          lookAtThis && input.visibility === "private" ? "private" : "members",
        status: lookAtThis ? "waiting" : null,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;

    const saved = await attachUploads({
      userId: member.user.id,
      postId: post.id,
      paths: input.uploads.map((upload) => upload.path),
      names: input.uploads.map((upload) => upload.name),
      allowPdf: lookAtThis,
    });
    // Files were sent but none could be saved: no half post, and the
    // member's monthly request is not used up.
    if (input.uploads.length > 0 && saved === 0) {
      await admin.from("community_posts").delete().eq("id", post.id);
      return fail("invalid");
    }
    await logUsage(admin, member.user.id, lookAtThis ? ["post", "look"] : ["post"]);
    after(() =>
      detectAndStoreLanguage("post", post.id, body.length > 20 ? body : title)
    );
    revalidatePath("/[locale]/community", "layout");
    return { ok: true, id: post.id };
  } catch (error) {
    console.error("Creating community post failed:", error);
    return fail("error");
  }
}

/** Removes the stored files and Bunny videos of posts before their rows go. */
async function purgePostFiles(postIds: string[]) {
  if (!postIds.length) return;
  const admin = createAdminClient();
  const [{ data: media }, { data: videos }] = await Promise.all([
    admin.from("community_media").select("path").in("post_id", postIds),
    admin.from("community_videos").select("id").in("post_id", postIds),
  ]);
  await removeMediaFiles((media ?? []).map((item) => item.path));
  await Promise.all((videos ?? []).map((video) => deleteVideo(video.id)));
}

export async function deleteMyPost(id: string): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  if (!UUID.test(id)) return fail("invalid");
  const admin = createAdminClient();
  const { data: post } = await admin
    .from("community_posts")
    .select("id, author_id")
    .eq("id", id)
    .maybeSingle<{ id: string; author_id: string }>();
  if (!post || (post.author_id !== member.user.id && !member.isAdmin)) {
    return fail("auth");
  }
  try {
    await purgePostTranslations(admin, [id]);
    await purgePostFiles([id]);
    const { error } = await admin.from("community_posts").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/[locale]/community", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Deleting community post failed:", error);
    return fail("error");
  }
}

// --- Comments -------------------------------------------------------------------

export async function addComment(input: {
  postId: string;
  parentId?: string | null;
  body: string;
  locale: string;
}): Promise<ActionResult<{ id: string }>> {
  const member = await getMember();
  if (!member) return fail("auth");
  const body = String(input.body ?? "").trim();
  if (!UUID.test(input.postId) || body.length < 1 || body.length > 4000) {
    return fail("invalid");
  }
  // Read through the member's own session: no comment on a post they can't see.
  const supabase = await createClient();
  const { data: post } = await supabase
    .from("community_posts")
    .select("id, author_id, title")
    .eq("id", input.postId)
    .maybeSingle<{ id: string; author_id: string; title: string }>();
  if (!post) return fail("invalid");

  const admin = createAdminClient();
  try {
    let parentId: string | null = null;
    if (input.parentId) {
      if (!UUID.test(input.parentId)) return fail("invalid");
      const { data: parent } = await supabase
        .from("community_comments")
        .select("id, post_id, parent_id")
        .eq("id", input.parentId)
        .maybeSingle<{ id: string; post_id: string; parent_id: string | null }>();
      if (!parent || parent.post_id !== post.id) return fail("invalid");
      // One level only: a reply to a reply joins the same thread.
      parentId = parent.parent_id ?? parent.id;
    }
    if (
      !member.isAdmin &&
      (await usedToday(admin, member.user.id, "comment")) >= COMMUNITY.commentsPerDay
    ) {
      return fail("limit");
    }
    const { data: comment, error } = await admin
      .from("community_comments")
      .insert({
        post_id: post.id,
        parent_id: parentId,
        author_id: member.user.id,
        body,
        lang: member.isAdmin ? "sk" : asLocale(input.locale),
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    await logUsage(admin, member.user.id, ["comment"]);

    after(async () => {
      await detectAndStoreLanguage("comment", comment.id, body);
      if (post.author_id === member.user.id) return;
      // Only authors who asked for it in their profile.
      const { data: author } = await admin
        .from("community_profiles")
        .select("notify_comments, locale")
        .eq("user_id", post.author_id)
        .maybeSingle<{ notify_comments: boolean; locale: string | null }>();
      if (!author?.notify_comments) return;
      const { data: membership } = await admin
        .from("community_memberships")
        .select("email, blocked")
        .eq("user_id", post.author_id)
        .maybeSingle<{ email: string; blocked: boolean }>();
      if (!membership?.email || membership.blocked) return;
      await sendCommentEmail({
        email: membership.email,
        locale: author.locale,
        postId: post.id,
        title: post.title,
        commenter: member.profile.display_name,
      });
    });
    revalidatePath("/[locale]/community", "layout");
    return { ok: true, id: comment.id };
  } catch (error) {
    console.error("Adding community comment failed:", error);
    return fail("error");
  }
}

export async function deleteMyComment(id: string): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  if (!UUID.test(id)) return fail("invalid");
  const admin = createAdminClient();
  const { data: comment } = await admin
    .from("community_comments")
    .select("id, author_id")
    .eq("id", id)
    .maybeSingle<{ id: string; author_id: string }>();
  if (!comment || (comment.author_id !== member.user.id && !member.isAdmin)) {
    return fail("auth");
  }
  // Replies go with the comment.
  const { data: replies } = await admin
    .from("community_comments")
    .select("id")
    .eq("parent_id", id);
  await purgeTranslations(admin, {
    comment: [id, ...(replies ?? []).map((row) => row.id)],
  });
  const { error } = await admin.from("community_comments").delete().eq("id", id);
  if (error) return fail("error");
  revalidatePath("/[locale]/community", "layout");
  return { ok: true };
}

// --- Build of the month: "I built it" -----------------------------------------

export async function submitBuild(input: {
  postId: string;
  body: string;
  timeSpent: string;
  materialCost: string;
  wouldChange: string;
  uploads: { path: string; name?: string }[];
  locale: string;
}): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  const text = (value: unknown, max: number) =>
    String(value ?? "").trim().slice(0, max);
  const body = text(input.body, 1500);
  if (
    !UUID.test(input.postId) ||
    !Array.isArray(input.uploads) ||
    input.uploads.length < 1 ||
    input.uploads.length > COMMUNITY.maxPhotos
  ) {
    return fail("invalid");
  }
  const supabase = await createClient();
  const { data: post } = await supabase
    .from("community_posts")
    .select("id, type")
    .eq("id", input.postId)
    .maybeSingle<{ id: string; type: string }>();
  if (!post || post.type !== "build_of_the_month") return fail("invalid");

  const admin = createAdminClient();
  try {
    const { data: build, error } = await admin
      .from("community_builds")
      .insert({
        post_id: post.id,
        author_id: member.user.id,
        body,
        time_spent: text(input.timeSpent, 120),
        material_cost: text(input.materialCost, 120),
        would_change: text(input.wouldChange, 800),
        lang: asLocale(input.locale),
      })
      .select("id")
      .single<{ id: string }>();
    if (error) {
      if (error.code === "23505") return fail("exists");
      throw error;
    }
    const saved = await attachUploads({
      userId: member.user.id,
      postId: post.id,
      buildId: build.id,
      paths: input.uploads.map((upload) => upload.path),
      allowPdf: false,
    });
    if (!saved) {
      await admin.from("community_builds").delete().eq("id", build.id);
      return fail("invalid");
    }
    const sample = [body, input.wouldChange].join(" ").trim();
    after(() => detectAndStoreLanguage("build", build.id, sample));
    revalidatePath("/[locale]/community", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Saving community build failed:", error);
    return fail("error");
  }
}

export async function deleteMyBuild(id: string): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  if (!UUID.test(id)) return fail("invalid");
  const admin = createAdminClient();
  const { data: build } = await admin
    .from("community_builds")
    .select("id, author_id")
    .eq("id", id)
    .maybeSingle<{ id: string; author_id: string }>();
  if (!build || (build.author_id !== member.user.id && !member.isAdmin)) {
    return fail("auth");
  }
  const { data: media } = await admin
    .from("community_media")
    .select("path")
    .eq("build_id", id);
  await removeMediaFiles((media ?? []).map((item) => item.path));
  await purgeTranslations(admin, { build: [id] });
  const { error } = await admin.from("community_builds").delete().eq("id", id);
  if (error) return fail("error");
  revalidatePath("/[locale]/community", "layout");
  return { ok: true };
}

// --- Price this job -------------------------------------------------------------

export async function submitGuess(input: {
  postId: string;
  amount: number;
}): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!UUID.test(input.postId) || !Number.isFinite(amount) || amount <= 0 || amount >= 10_000_000) {
    return fail("invalid");
  }
  const supabase = await createClient();
  const { data: post } = await supabase
    .from("community_posts")
    .select("id, type, revealed_at")
    .eq("id", input.postId)
    .maybeSingle<{ id: string; type: string; revealed_at: string | null }>();
  if (!post || post.type !== "price_this_job") return fail("invalid");
  if (post.revealed_at) return fail("closed");
  const { error } = await createAdminClient()
    .from("community_guesses")
    .insert({ post_id: post.id, user_id: member.user.id, amount_eur: amount });
  if (error) {
    if (error.code === "23505") return fail("exists");
    console.error("Saving guess failed:", error);
    return fail("error");
  }
  revalidatePath("/[locale]/community", "layout");
  return { ok: true };
}

// --- Report ----------------------------------------------------------------------

export async function reportContent(input: {
  kind: "post" | "comment" | "build";
  id: string;
  reason: string;
}): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  if (!UUID.test(input.id) || !["post", "comment", "build"].includes(input.kind)) {
    return fail("invalid");
  }
  const table = {
    post: "community_posts",
    comment: "community_comments",
    build: "community_builds",
  }[input.kind];
  const column = `${input.kind}_id`;
  // Only something the member can actually see can be reported.
  const supabase = await createClient();
  const { data: target } = await supabase
    .from(table)
    .select("id")
    .eq("id", input.id)
    .maybeSingle();
  if (!target) return fail("invalid");

  const admin = createAdminClient();
  const { count } = await admin
    .from("community_reports")
    .select("id", { count: "exact", head: true })
    .eq("reporter_id", member.user.id)
    .eq(column, input.id)
    .is("resolved_at", null);
  if ((count ?? 0) > 0) return { ok: true };
  const { error } = await admin.from("community_reports").insert({
    reporter_id: member.user.id,
    [column]: input.id,
    reason: String(input.reason ?? "").trim().slice(0, 500),
  });
  if (error) {
    console.error("Saving report failed:", error);
    return fail("error");
  }
  return { ok: true };
}

// --- Profile ---------------------------------------------------------------------

export async function updateProfile(input: {
  displayName: string;
  country: string;
  room: string;
  notifyComments: boolean;
  locale: string;
}): Promise<ActionResult> {
  const member = await getMember();
  if (!member) return fail("auth");
  const displayName = String(input.displayName ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const country = String(input.country ?? "").trim().toUpperCase();
  if (
    displayName.length < 2 ||
    displayName.length > 40 ||
    !isRoom(input.room) ||
    (country !== "" && !/^[A-Z]{2}$/.test(country)) ||
    // "Tom" marks the owner's posts; nobody else gets to look like him.
    (!member.isAdmin && /^tom(\s|$)|tallwoodmaker/i.test(displayName))
  ) {
    return fail("invalid");
  }
  // With the service role, after the checks above: members have no direct
  // write to their profile, so the name rule can't be skipped.
  const { error } = await createAdminClient()
    .from("community_profiles")
    .update({
      display_name: displayName,
      country: country || null,
      room: input.room,
      notify_comments: !!input.notifyComments,
      locale: asLocale(input.locale),
    })
    .eq("user_id", member.user.id);
  if (error) {
    console.error("Updating community profile failed:", error);
    return fail("error");
  }
  revalidatePath("/[locale]/community", "layout");
  return { ok: true };
}

/**
 * Deletes the member's account with everything they wrote: posts, comments,
 * builds, guesses, photos, the profile and the sign-in itself. The
 * subscription ends now, so nothing more is charged.
 */
export async function deleteMyAccount(formData: FormData) {
  const locale = asLocale(formData.get("locale"));
  const viewer = await getViewer();
  if (!viewer.user || !viewer.membership) {
    return redirect({ href: "/community/join", locale });
  }
  if (viewer.isAdmin || formData.get("confirm") !== "DELETE") {
    return redirect({ href: "/community/profile?error=delete", locale });
  }
  const userId = viewer.user.id;
  const admin = createAdminClient();
  try {
    if (viewer.membership.stripe_subscription_id) {
      await cancelCommunitySubscription(viewer.membership.stripe_subscription_id);
    }
    const { data: posts } = await admin
      .from("community_posts")
      .select("id")
      .eq("author_id", userId);
    const postIds = (posts ?? []).map((post) => post.id);
    await purgePostTranslations(admin, postIds);
    // Their comments and builds under other people's posts.
    const [{ data: ownComments }, { data: ownBuilds }] = await Promise.all([
      admin.from("community_comments").select("id").eq("author_id", userId),
      admin.from("community_builds").select("id").eq("author_id", userId),
    ]);
    await purgeTranslations(admin, {
      comment: (ownComments ?? []).map((row) => row.id),
      build: (ownBuilds ?? []).map((row) => row.id),
    });
    await purgePostFiles(postIds);
    // Photos of their builds under other people's posts.
    const { data: media } = await admin
      .from("community_media")
      .select("path")
      .eq("owner_id", userId);
    await removeMediaFiles((media ?? []).map((item) => item.path));
    await admin.storage
      .from("community-media")
      .list(`incoming/${userId}`, { limit: 1000 })
      .then(({ data }) =>
        data?.length
          ? removeMediaFiles(data.map((file) => `incoming/${userId}/${file.name}`))
          : undefined
      );
    // The profile takes posts, comments, builds, guesses and media rows
    // with it; removing the sign-in removes the profile and the membership.
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
    // The founding seat stays taken, but no longer points at a person.
    await admin
      .from("community_founding_seats")
      .update({ user_id: null })
      .eq("user_id", userId);
  } catch (error) {
    console.error("Deleting community account failed:", error);
    return redirect({ href: "/community/profile?error=delete", locale });
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  return redirect({ href: "/community?deleted=1", locale });
}
