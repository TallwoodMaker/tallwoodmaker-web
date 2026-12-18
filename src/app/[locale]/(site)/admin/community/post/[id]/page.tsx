import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { typeKey } from "@/config/community";
import { signMedia } from "@/lib/community/media";
import { localize, shownKey } from "@/lib/community/translate";
import type { Build, Comment, Media, Post } from "@/lib/community/types";
import { AdminFrame, Panel, adminGate } from "../../guard";
import { AdminButton, AnswerForm, EditPostForm, RevealForm } from "../../forms";

export const metadata: Metadata = {
  title: "Community post",
  robots: { index: false, follow: false },
};

type VideoRow = {
  id: string;
  purpose: string;
  status: string;
  captions_status: string;
  captions_langs: string[];
  captions_error: string | null;
};

const AUTHOR = "user_id, display_name, country, room, is_tom";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Bratislava",
  });

/**
 * One post as Tom works with it: the member's text (with a Slovak
 * translation under it), the answer or reveal form, the builds and
 * comments with Hide / Delete, the video and its captions.
 */
export default async function AdminCommunityPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const gate = await adminGate();
  if (!gate.ok) return gate.screen;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = createAdminClient();

  const { data: post } = await admin
    .from("community_posts")
    .select(`*, author:community_profiles!community_posts_author_id_fkey(${AUTHOR})`)
    .eq("id", id)
    .maybeSingle<Post>();
  if (!post) notFound();

  const [comments, builds, media, videos, guesses] = await Promise.all([
    admin
      .from("community_comments")
      .select(`*, author:community_profiles!community_comments_author_id_fkey(${AUTHOR})`)
      .eq("post_id", id)
      .order("created_at")
      .returns<Comment[]>(),
    admin
      .from("community_builds")
      .select(`*, author:community_profiles!community_builds_author_id_fkey(${AUTHOR})`)
      .eq("post_id", id)
      .order("created_at", { ascending: false })
      .returns<Build[]>(),
    admin.from("community_media").select("*").eq("post_id", id).order("sort").returns<Media[]>(),
    admin
      .from("community_videos")
      .select("id, purpose, status, captions_status, captions_langs, captions_error")
      .eq("post_id", id)
      .returns<VideoRow[]>(),
    post.type === "price_this_job"
      ? admin.from("community_guesses").select("amount_eur").eq("post_id", id)
      : Promise.resolve({ data: [] as { amount_eur: number }[] }),
  ]);
  const files = await signMedia(media.data ?? []);
  const mine = post.author_id === gate.user.id;

  // Members write in their own language; Tom reads Slovak.
  const slovak = await localize(
    [
      { entity: "post", id: post.id, field: "title", text: post.title, lang: post.lang },
      { entity: "post", id: post.id, field: "body", text: post.body, lang: post.lang },
      ...(comments.data ?? []).map((comment) => ({
        entity: "comment" as const,
        id: comment.id,
        field: "body",
        text: comment.body,
        lang: comment.lang,
      })),
      ...(builds.data ?? []).flatMap((build) =>
        (["body", "would_change"] as const).map((field) => ({
          entity: "build" as const,
          id: build.id,
          field,
          text: build[field],
          lang: build.lang,
        }))
      ),
    ],
    "sk"
  );
  const sk = (entity: string, entityId: string, field: string, original: string) => {
    const shown = slovak.get(shownKey(entity, entityId, field));
    return shown?.original !== undefined && shown.text !== original ? shown.text : null;
  };
  const amounts = (guesses.data ?? []).map((guess) => Number(guess.amount_eur)).sort((a, b) => a - b);

  return (
    <AdminFrame title={post.title}>
      <div className="flex flex-col gap-3">
        <p className="label-mono font-bold">
          {typeKey(post.type).replace(/([A-Z])/g, " $1").toUpperCase()} · {post.room} ·{" "}
          {post.author?.display_name ?? "—"} · {when(post.created_at)}
          {post.visibility === "private" ? " · ONLY ME AND TOM" : ""}
          {post.hidden ? " · HIDDEN" : ""}
          {post.status ? ` · ${post.status.toUpperCase()}` : ""}
        </p>
        {sk("post", post.id, "title", post.title) && (
          <p className="text-[17px] font-bold text-ink-soft">SK: {sk("post", post.id, "title", post.title)}</p>
        )}
        {post.body && <p className="whitespace-pre-line break-words text-[17px] leading-[1.55]">{post.body}</p>}
        {sk("post", post.id, "body", post.body) && (
          <p className="whitespace-pre-line break-words border-l-4 border-brand pl-4 text-[17px] leading-[1.55]">
            {sk("post", post.id, "body", post.body)}
          </p>
        )}
        {files.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {files.map((file) => (
              <li key={file.id}>
                <a href={file.url} target="_blank" rel="noopener" className="block border border-ink">
                  {file.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={file.url} alt="" className="aspect-square w-full object-cover" />
                  ) : (
                    <span className="flex aspect-square items-center justify-center p-3 text-center text-[14px] font-bold">
                      PDF · {file.role}
                      <br />
                      {file.name ?? ""}
                    </span>
                  )}
                </a>
                <p className="label-mono mt-1">{file.role}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href={`/community/post/${post.id}`} className="btn btn-secondary">
            See as a member
          </Link>
          {post.visibility !== "private" && !post.hidden && (
            <AdminButton
              action={{ kind: "public", id: post.id, value: !post.show_public }}
              label={post.show_public ? "Public: on. Turn off" : "Show on public page"}
              strong={post.show_public}
            />
          )}
          <AdminButton
            action={{ kind: "hide", target: "post", id: post.id, value: !post.hidden }}
            label={post.hidden ? "Unhide" : "Hide"}
          />
          <AdminButton
            action={{ kind: "delete", target: "post", id: post.id }}
            label="Delete"
            confirm="Delete this post with its comments and files?"
            after="/admin/community"
          />
          {!mine && post.author && (
            <AdminButton
              action={{ kind: "block", id: post.author_id, value: true }}
              label="Block member"
              confirm="Block and end their subscription now?"
            />
          )}
        </div>
      </div>

      {(videos.data?.length ?? 0) > 0 && (
        <Panel title="Video">
          <ul className="flex flex-col">
            {videos.data!.map((video) => (
              <li key={video.id} className="flex flex-col gap-2 border-b border-ink py-3 text-[15px]">
                <p>
                  <strong>{video.purpose}</strong> · video: {video.status} · captions: {video.captions_status}
                  {video.captions_langs.length ? ` (${video.captions_langs.join(", ")})` : ""}
                </p>
                {video.captions_error && <p className="font-bold">{video.captions_error}</p>}
                <div className="flex flex-wrap gap-2">
                  <AdminButton action={{ kind: "video", id: video.id }} label="Check now" />
                  {(video.captions_status === "failed" || video.captions_error) && (
                    <AdminButton action={{ kind: "captions", id: video.id }} label="Try captions again" strong />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {post.type === "look_at_this" && (
        <Panel
          title={post.status === "answered" ? "Your answer" : "Answer this request"}
          note={
            post.visibility === "private"
              ? "Private: only this member and you see the request and the answer."
              : "Visible to all members; the answer joins the searchable archive."
          }
        >
          <AnswerForm postId={post.id} title={post.title} answer={post.answer_body ?? ""} />
        </Panel>
      )}

      {post.type === "price_this_job" && (
        <Panel
          title={post.revealed_at ? "Reveal (published)" : "Reveal the price"}
          note={
            amounts.length
              ? `${amounts.length} ${amounts.length === 1 ? "guess" : "guesses"} so far, from €${amounts[0]} to €${amounts[amounts.length - 1]}.`
              : "No guesses yet."
          }
        >
          <RevealForm postId={post.id} title={post.title} reveal={post.fields.reveal} />
        </Panel>
      )}

      {post.type === "build_of_the_month" && (
        <Panel title={`“I built it” (${builds.data?.length ?? 0})`}>
          {builds.data?.length ? (
            <ul className="flex flex-col">
              {builds.data.map((build) => (
                <li key={build.id} className="flex flex-col gap-2 border-b border-ink py-4">
                  <p className="label-mono font-bold">
                    {build.author?.display_name ?? "—"} · {when(build.created_at)}
                    {build.hidden ? " · HIDDEN" : ""}
                  </p>
                  <ul className="grid grid-cols-3 gap-2">
                    {files
                      .filter((file) => file.build_id === build.id)
                      .map((file) => (
                        <li key={file.id}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={file.url} alt="" className="aspect-square w-full object-cover" />
                        </li>
                      ))}
                  </ul>
                  <p className="whitespace-pre-line break-words text-[16px]">
                    {sk("build", build.id, "body", build.body) ?? build.body}
                  </p>
                  <p className="text-[15px] text-ink-soft">
                    Time: {build.time_spent || "—"} · Material: {build.material_cost || "—"}
                  </p>
                  {build.would_change && (
                    <p className="text-[15px] text-ink-soft">
                      Would change: {sk("build", build.id, "would_change", build.would_change) ?? build.would_change}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <AdminButton
                      action={{ kind: "hide", target: "build", id: build.id, value: !build.hidden }}
                      label={build.hidden ? "Unhide" : "Hide"}
                    />
                    <AdminButton
                      action={{ kind: "delete", target: "build", id: build.id }}
                      label="Delete"
                      confirm="Delete this build?"
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-ink-muted">Nobody has posted a build yet.</p>
          )}
        </Panel>
      )}

      <Panel title={`Comments (${comments.data?.length ?? 0})`} note="Reply from the member view.">
        {comments.data?.length ? (
          <ul className="flex flex-col">
            {comments.data.map((comment) => (
              <li
                key={comment.id}
                className={`flex flex-col gap-2 border-b border-ink py-3 ${comment.parent_id ? "pl-5" : ""}`}
              >
                <p className="label-mono font-bold">
                  {comment.author?.display_name ?? "—"} · {when(comment.created_at)}
                  {comment.hidden ? " · HIDDEN" : ""}
                </p>
                <p className="whitespace-pre-line break-words text-[16px]">{comment.body}</p>
                {sk("comment", comment.id, "body", comment.body) && (
                  <p className="whitespace-pre-line break-words border-l-4 border-brand pl-3 text-[16px]">
                    {sk("comment", comment.id, "body", comment.body)}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <AdminButton
                    action={{ kind: "hide", target: "comment", id: comment.id, value: !comment.hidden }}
                    label={comment.hidden ? "Unhide" : "Hide"}
                  />
                  <AdminButton
                    action={{ kind: "delete", target: "comment", id: comment.id }}
                    label="Delete"
                    confirm="Delete this comment?"
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">No comments.</p>
        )}
      </Panel>

      {mine && (
        <Panel title="Edit this post">
          <EditPostForm
            post={{
              id: post.id,
              type: post.type,
              title: post.title,
              body: post.body,
              room: post.room,
              deadline: post.fields.deadline,
            }}
          />
        </Panel>
      )}
    </AdminFrame>
  );
}
