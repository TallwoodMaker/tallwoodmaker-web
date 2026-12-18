import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMUNITY, typeKey, type PostType } from "@/config/community";
import { COMMUNITY_OPEN } from "@/lib/config";
import { translationConfigured } from "@/lib/community/translate";
import { videoConfigured } from "@/lib/community/video";
import { AdminFrame, Panel, adminGate } from "./guard";
import { AdminButton, LimitForm, PartnerCodeForm } from "./forms";

export const metadata: Metadata = {
  title: "Community admin",
  robots: { index: false, follow: false },
};

type Row = {
  id: string;
  type: PostType;
  title: string;
  visibility: string;
  status: string | null;
  revealed_at: string | null;
  show_public: boolean;
  hidden: boolean;
  created_at: string;
  fields: { month?: string; deadline?: string };
  author: { display_name: string; is_tom: boolean } | null;
};

type Report = {
  id: string;
  reason: string;
  created_at: string;
  post_id: string | null;
  comment_id: string | null;
  build_id: string | null;
  reporter: { display_name: string } | null;
  post: { id: string; title: string } | null;
  comment: { id: string; post_id: string; body: string } | null;
  build: { id: string; post_id: string; body: string } | null;
};

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Bratislava",
  });
const label = (type: PostType) =>
  typeKey(type)
    .replace(/([A-Z])/g, " $1")
    .toUpperCase();

const POST_COLUMNS =
  "id, type, title, visibility, status, revealed_at, show_public, hidden, created_at, fields, author:community_profiles!community_posts_author_id_fkey(display_name, is_tom)";

export default async function CommunityAdminPage() {
  const gate = await adminGate();
  if (!gate.ok) return gate.screen;
  const admin = createAdminClient();

  const [founding, active, waiting, unrevealed, reports, recent, setting, codes, publicCount, stuck] =
    await Promise.all([
      admin
        .from("community_memberships")
        .select("user_id", { count: "exact", head: true })
        .eq("founding", true),
      admin
        .from("community_memberships")
        .select("user_id", { count: "exact", head: true })
        .eq("role", "member")
        .eq("blocked", false)
        .in("subscription_status", ["active", "trialing"]),
      admin
        .from("community_posts")
        .select(POST_COLUMNS)
        .eq("type", "look_at_this")
        .eq("status", "waiting")
        .order("created_at", { ascending: true })
        .returns<Row[]>(),
      admin
        .from("community_posts")
        .select(POST_COLUMNS)
        .eq("type", "price_this_job")
        .is("revealed_at", null)
        .order("created_at", { ascending: true })
        .returns<Row[]>(),
      admin
        .from("community_reports")
        .select(
          "id, reason, created_at, post_id, comment_id, build_id, reporter:community_profiles!community_reports_reporter_id_fkey(display_name), post:community_posts(id, title), comment:community_comments(id, post_id, body), build:community_builds(id, post_id, body)"
        )
        .is("resolved_at", null)
        .order("created_at", { ascending: true })
        .returns<Report[]>(),
      admin
        .from("community_posts")
        .select(POST_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(40)
        .returns<Row[]>(),
      admin
        .from("community_settings")
        .select("value")
        .eq("key", "look_at_this_per_month")
        .maybeSingle<{ value: number }>(),
      admin
        .from("community_partner_codes")
        .select("id, partner, description, code, url, active")
        .order("sort")
        .order("created_at"),
      admin
        .from("community_posts")
        .select("id", { count: "exact", head: true })
        .eq("show_public", true),
      admin
        .from("community_videos")
        .select("id, post_id, status, captions_status, captions_error")
        .or("captions_status.eq.failed,status.eq.failed")
        .limit(20),
    ]);

  const taken = founding.count ?? 0;
  const builds = (recent.data ?? []).filter((post) => post.type === "build_of_the_month");

  return (
    <AdminFrame title="Community admin" back={false}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border-2 border-ink p-4">
          <p className="label-mono font-bold">Founding seats</p>
          <p className="font-display text-[34px] font-bold leading-[1.1] tabular-nums">
            {taken} / {COMMUNITY.foundingSeats}
          </p>
          <p className="text-[14px] text-ink-muted">
            {Math.max(0, COMMUNITY.foundingSeats - taken)} left
          </p>
        </div>
        <div className="border-2 border-ink p-4">
          <p className="label-mono font-bold">Paying members now</p>
          <p className="font-display text-[34px] font-bold leading-[1.1] tabular-nums">
            {active.count ?? 0}
          </p>
        </div>
        <div className={`border-2 border-ink p-4 ${COMMUNITY_OPEN ? "bg-brand" : ""}`}>
          <p className="label-mono font-bold">Switch</p>
          <p className="font-display text-[26px] font-bold leading-[1.15]">
            {COMMUNITY_OPEN ? "Open" : "Closed (waitlist)"}
          </p>
          <p className="text-[14px] text-ink-muted">COMMUNITY_OPEN</p>
        </div>
      </div>

      <Link href="/admin/community/new" className="btn btn-yellow h-[60px] w-full text-[17px]">
        New post
      </Link>

      {(!videoConfigured() || !translationConfigured()) && (
        <p className="border-l-4 border-brand pl-4 text-[15px] font-bold">
          {!videoConfigured() && "Video hosting keys (BUNNY_STREAM_*) are missing: video upload is off. "}
          {!translationConfigured() &&
            "ANTHROPIC_API_KEY is missing: texts are shown in the original language only."}
        </p>
      )}

      <Panel title={`Look at this: waiting (${waiting.data?.length ?? 0})`} note="Oldest first.">
        {waiting.data?.length ? (
          <ul className="flex flex-col">
            {waiting.data.map((post) => (
              <li key={post.id} className="border-b border-ink">
                <Link
                  href={`/admin/community/post/${post.id}`}
                  className="flex min-h-[60px] flex-col justify-center gap-0.5 py-2 hover:bg-brand focus-visible:bg-brand"
                >
                  <span className="text-[17px] font-bold">{post.title}</span>
                  <span className="text-[13px] text-ink-muted">
                    {post.author?.display_name ?? "—"} · {day(post.created_at)} ·{" "}
                    {post.visibility === "private" ? "only me and Tom" : "all members"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">Nothing waiting.</p>
        )}
      </Panel>

      <Panel title={`Reports (${reports.data?.length ?? 0})`}>
        {reports.data?.length ? (
          <ul className="flex flex-col">
            {reports.data.map((report) => {
              const target = report.post_id ? "post" : report.comment_id ? "comment" : "build";
              const id = (report.post_id ?? report.comment_id ?? report.build_id)!;
              const postId = report.post?.id ?? report.comment?.post_id ?? report.build?.post_id;
              const text = report.post?.title ?? report.comment?.body ?? report.build?.body ?? "";
              return (
                <li key={report.id} className="flex flex-col gap-2 border-b border-ink py-4">
                  <p className="label-mono font-bold">
                    {target} · {day(report.created_at)} · by {report.reporter?.display_name ?? "former member"}
                  </p>
                  <p className="break-words text-[16px]">
                    {text.slice(0, 300)}
                    {text.length > 300 ? "…" : ""}
                  </p>
                  {report.reason && (
                    <p className="text-[15px] text-ink-soft">Reason: {report.reason}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {postId && (
                      <Link href={`/admin/community/post/${postId}`} className="btn btn-secondary">
                        Open
                      </Link>
                    )}
                    <AdminButton action={{ kind: "hide", target, id, value: true }} label="Hide" strong />
                    <AdminButton
                      action={{ kind: "delete", target, id }}
                      label="Delete"
                      confirm="Delete for good?"
                    />
                    <AdminButton action={{ kind: "resolve", id: report.id }} label="Keep, close report" />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">No open reports.</p>
        )}
      </Panel>

      <Panel title={`Price this job: not revealed (${unrevealed.data?.length ?? 0})`}>
        {unrevealed.data?.length ? (
          <ul className="flex flex-col">
            {unrevealed.data.map((post) => (
              <li key={post.id} className="border-b border-ink">
                <Link
                  href={`/admin/community/post/${post.id}`}
                  className="flex min-h-[52px] items-center justify-between gap-3 py-2 text-[17px] font-bold hover:bg-brand focus-visible:bg-brand"
                >
                  <span>{post.title}</span>
                  <span className="label-mono flex-none">{day(post.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">Nothing to reveal.</p>
        )}
      </Panel>

      <Panel title="Build of the month">
        {builds.length ? (
          <ul className="flex flex-col">
            {builds.map((post) => (
              <li key={post.id} className="border-b border-ink">
                <Link
                  href={`/admin/community/post/${post.id}`}
                  className="flex min-h-[52px] items-center justify-between gap-3 py-2 text-[17px] font-bold hover:bg-brand focus-visible:bg-brand"
                >
                  <span>{post.title}</span>
                  <span className="label-mono flex-none">
                    {post.fields.month ?? ""} · until {post.fields.deadline ?? "—"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">No build of the month yet.</p>
        )}
      </Panel>

      {(stuck.data?.length ?? 0) > 0 && (
        <Panel title="Videos that need a look">
          <ul className="flex flex-col">
            {stuck.data!.map((video) => (
              <li key={video.id} className="flex flex-wrap items-center gap-3 border-b border-ink py-3 text-[15px]">
                <span className="min-w-0 flex-1 break-words">
                  {video.status === "failed" ? "Video failed to process" : "Captions failed"}
                  {video.captions_error ? `: ${video.captions_error}` : ""}
                </span>
                {video.post_id && (
                  <Link href={`/admin/community/post/${video.post_id}`} className="btn btn-secondary">
                    Open post
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel
        title="Posts"
        note={`“Public” shows a post on the public /community page (the three newest are shown; ${publicCount.count ?? 0} marked now).`}
      >
        {recent.data?.length ? (
          <ul className="flex flex-col">
            {recent.data.map((post) => (
              <li key={post.id} className="flex flex-col gap-2 border-b border-ink py-3">
                <Link
                  href={`/admin/community/post/${post.id}`}
                  className="flex flex-col gap-0.5 hover:underline focus-visible:underline"
                >
                  <span className="label-mono font-bold">
                    {label(post.type)} · {day(post.created_at)} · {post.author?.display_name ?? "—"}
                    {post.hidden ? " · HIDDEN" : ""}
                    {post.visibility === "private" ? " · PRIVATE" : ""}
                  </span>
                  <span className="text-[17px] font-bold">{post.title}</span>
                </Link>
                {post.visibility !== "private" && !post.hidden && (
                  <div>
                    <AdminButton
                      action={{ kind: "public", id: post.id, value: !post.show_public }}
                      label={post.show_public ? "Public: on. Turn off" : "Show on public page"}
                      strong={post.show_public}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">No posts yet.</p>
        )}
      </Panel>

      <Panel title="Settings">
        <LimitForm value={Number(setting.data?.value ?? COMMUNITY.lookAtThisPerMonth)} />
      </Panel>

      <Panel
        title="Partner codes (Library)"
        note="Members see the active ones in the Library, exactly as entered here."
      >
        {(codes.data?.length ?? 0) > 0 && (
          <ul className="flex flex-col">
            {codes.data!.map((code) => (
              <li key={code.id} className="flex flex-col gap-2 border-b border-ink py-3">
                <p className="text-[16px]">
                  <strong>{code.partner}</strong> · <code>{code.code}</code>
                  {!code.active && " · off"}
                </p>
                {code.description && <p className="text-[15px] text-ink-soft">{code.description}</p>}
                <div className="flex flex-wrap gap-2">
                  <AdminButton
                    action={{ kind: "codeActive", id: code.id, value: !code.active }}
                    label={code.active ? "Turn off" : "Turn on"}
                  />
                  <AdminButton
                    action={{ kind: "codeDelete", id: code.id }}
                    label="Delete"
                    confirm="Delete this code?"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <PartnerCodeForm />
      </Panel>
    </AdminFrame>
  );
}
