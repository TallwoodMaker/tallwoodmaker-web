import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { typeKey, type PostType } from "@/config/community";
import { formatShortDate } from "@/lib/format";
import { videoEmbedUrl } from "@/lib/community/video";
import type { Author, Media, Shown, Video } from "@/lib/community/types";
import type { FeedItem, Texts } from "@/lib/community/data";
import Translated from "./Translated";

/** Post type as a small label in capitals. */
export async function TypeTag({ type }: { type: PostType }) {
  const t = await getTranslations("community.types");
  return (
    <span className="inline-block border-2 border-ink px-2 py-1 label-mono font-bold">
      {t(typeKey(type))}
    </span>
  );
}

/** Marks Tom's own posts and comments. */
export function TomTag() {
  return (
    <span className="inline-block bg-ink px-2 py-1 label-mono font-bold text-white">
      TOM
    </span>
  );
}

function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "TOM · Jana · Slovakia · 6 Jan 2027" under a post or comment. */
export async function AuthorLine({
  author,
  date,
  room,
}: {
  author: Author | null;
  date: string;
  room?: string | null;
}) {
  const locale = await getLocale();
  const t = await getTranslations("community");
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] leading-[1.4] text-ink-muted">
      {author?.is_tom && <TomTag />}
      {author ? (
        <Link
          href={`/community/member/${author.user_id}`}
          className="inline-flex min-h-6 items-center font-bold text-ink underline-offset-4 hover:underline focus-visible:underline"
        >
          {author.display_name}
        </Link>
      ) : (
        <span className="font-bold text-ink">{t("formerMember")}</span>
      )}
      {author?.country && <span>{countryName(author.country, locale)}</span>}
      {room && room !== "both" && (
        <span className="label-mono">{t(`rooms.${room}`)}</span>
      )}
      <time dateTime={date}>{formatShortDate(locale, date)}</time>
    </p>
  );
}

/** Photos of a post: one large, or a grid; each opens full size. */
export async function PhotoGrid({ photos }: { photos: Media[] }) {
  const t = await getTranslations("community.post");
  const shown = photos.filter((photo) => photo.kind === "image" && photo.url);
  if (!shown.length) return null;
  return (
    <ul
      className={`grid gap-2 ${shown.length === 1 ? "" : "grid-cols-2"} ${shown.length > 2 ? "nav:grid-cols-3" : ""}`}
    >
      {shown.map((photo, index) => (
        <li key={photo.id}>
          <a
            href={photo.url}
            target="_blank"
            rel="noopener"
            className="block bg-sand"
            aria-label={t("openPhoto", { number: index + 1 })}
          >
            {/* Signed, short-lived links: next/image can't cache them. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt=""
              width={photo.width ?? undefined}
              height={photo.height ?? undefined}
              loading={index === 0 ? "eager" : "lazy"}
              className={`w-full object-cover ${shown.length === 1 ? "max-h-[80vh] object-contain" : "aspect-square"}`}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** PDF attachments and downloads as plain rows. */
export async function FileList({ files }: { files: Media[] }) {
  const t = await getTranslations("community.post");
  const shown = files.filter((file) => file.kind === "pdf" && file.url);
  if (!shown.length) return null;
  return (
    <ul className="flex flex-col border-t-2 border-ink">
      {shown.map((file) => (
        <li key={file.id} className="border-b border-ink">
          <a
            href={file.url}
            target="_blank"
            rel="noopener"
            className="flex min-h-[52px] items-center justify-between gap-4 py-2 text-[16px] font-bold hover:bg-brand focus-visible:bg-brand"
          >
            <span className="min-w-0 break-words">
              {file.role === "plan"
                ? t("plan")
                : file.role === "cutlist"
                  ? t("cutlist")
                  : (file.name ?? t("file"))}
            </span>
            <span className="label-mono flex-none">PDF</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * A video from Bunny Stream with the captions of the reader's language
 * switched on, and the spoken text (translated) under it.
 */
export async function VideoBlock({
  video,
  transcript,
}: {
  video: Video;
  transcript?: Shown;
}) {
  const locale = await getLocale();
  const t = await getTranslations("community.video");
  const src = video.status === "ready" ? videoEmbedUrl(video, locale) : null;
  return (
    <div className="flex flex-col gap-4">
      {src ? (
        <div className="relative aspect-video bg-ink">
          <iframe
            src={src}
            title={t("title")}
            loading="lazy"
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      ) : (
        <p className="flex aspect-video items-center justify-center bg-sand px-6 text-center text-[16px] font-bold">
          {video.status === "failed" ? t("failed") : t("processing")}
        </p>
      )}
      {transcript?.text && (
        <details className="border-y-2 border-ink">
          <summary className="flex min-h-[52px] cursor-pointer items-center text-[15px] font-bold">
            {t("transcript")}
          </summary>
          <div className="pb-5">
            <Translated shown={transcript} className="text-[16px] leading-[1.6]" />
          </div>
        </details>
      )}
    </div>
  );
}

/** One row of the feed. The whole card leads to the post. */
export async function PostCard({ item, texts }: { item: FeedItem; texts: Texts }) {
  const t = await getTranslations("community");
  const { post } = item;
  const title = texts("post", post.id, "title");
  const body = texts("post", post.id, "body");
  const excerpt = body.text.length > 260 ? `${body.text.slice(0, 260).trimEnd()}…` : body.text;

  return (
    <article className="flex flex-col gap-3 border-b-2 border-ink py-6">
      <div className="flex flex-wrap items-center gap-2">
        <TypeTag type={post.type} />
        {post.type === "look_at_this" && post.status && (
          <span
            className={`inline-block px-2 py-1 label-mono font-bold ${post.status === "answered" ? "bg-ink text-white" : "bg-brand text-ink"}`}
          >
            {t(`look.${post.status}`)}
          </span>
        )}
        {post.visibility === "private" && (
          <span className="label-mono">{t("look.private")}</span>
        )}
        {post.type === "price_this_job" && (
          <span className="label-mono">
            {post.revealed_at ? t("price.revealed") : t("price.open")}
          </span>
        )}
      </div>
      <h2 className="text-[clamp(22px,3vw,28px)] leading-[1.15]">
        <Link
          href={`/community/post/${post.id}`}
          className="underline-offset-4 hover:underline focus-visible:underline"
        >
          {title.text}
        </Link>
      </h2>
      <AuthorLine author={post.author} date={post.created_at} room={post.room} />
      {item.photo?.url && (
        <Link href={`/community/post/${post.id}`} tabIndex={-1} aria-hidden="true" className="block bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.photo.url}
            alt=""
            width={item.photo.width ?? undefined}
            height={item.photo.height ?? undefined}
            loading="lazy"
            className="max-h-[520px] w-full object-cover"
          />
        </Link>
      )}
      {excerpt && (
        <p className="max-w-[720px] whitespace-pre-line break-words text-[17px] leading-[1.55] text-ink-soft">
          {excerpt}
        </p>
      )}
      <p className="flex flex-wrap gap-x-4 gap-y-1 label-mono">
        {item.hasVideo && <span>{t("feed.video")}</span>}
        {item.photos > 1 && <span>{t("feed.photos", { count: item.photos })}</span>}
        {post.type === "build_of_the_month" && item.builds > 0 && (
          <span>{t("feed.builds", { count: item.builds })}</span>
        )}
        <span>{t("feed.comments", { count: item.comments })}</span>
      </p>
    </article>
  );
}

/**
 * Members' navigation: a row under the site header on wide screens and a
 * fixed bar at the bottom on phones, where the thumb is.
 */
export async function MemberNav({
  current,
}: {
  current: "feed" | "new" | "library" | "profile" | "other";
}) {
  const t = await getTranslations("community.nav");
  const items = [
    { key: "feed", href: "/community/feed" },
    { key: "library", href: "/community/library" },
    { key: "new", href: "/community/new" },
    { key: "profile", href: "/community/profile" },
  ] as const;
  return (
    <>
      <nav
        aria-label={t("label")}
        className="hidden border-b-2 border-ink nav:block"
      >
        <ul className="container-page section-px flex items-stretch gap-8">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current === item.key ? "page" : undefined}
                className={`flex min-h-[52px] items-center border-b-4 text-[13px] font-bold uppercase tracking-[0.06em] ${current === item.key ? "border-brand" : "border-transparent hover:border-ink focus-visible:border-ink"}`}
              >
                {t(item.key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav
        aria-label={t("label")}
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)] nav:hidden"
      >
        <ul className="grid grid-cols-4">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current === item.key ? "page" : undefined}
                className={`flex min-h-[60px] items-center justify-center px-1 text-center text-[12px] font-bold uppercase leading-[1.2] tracking-[0.04em] ${current === item.key ? "bg-ink text-white" : item.key === "new" ? "bg-brand text-ink" : "text-ink"}`}
              >
                {t(item.key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

/** Page frame of the members' area: navigation, then a readable column. */
export async function MemberPage({
  current,
  wide = false,
  children,
}: {
  current: Parameters<typeof MemberNav>[0]["current"];
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <MemberNav current={current} />
      <div
        className={`container-page section-px pb-[calc(96px+env(safe-area-inset-bottom))] pt-[clamp(24px,4vw,48px)] nav:pb-[clamp(48px,7vw,96px)]`}
      >
        <div className={wide ? "" : "mx-auto max-w-[760px]"}>{children}</div>
      </div>
    </>
  );
}
