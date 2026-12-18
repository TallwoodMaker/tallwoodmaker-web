import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import {
  POST_TYPES,
  isPostType,
  isRoom,
  typeKey,
  type PostType,
  type Room,
} from "@/config/community";
import { PLACEHOLDER_NAME, requireMember } from "@/lib/community/access";
import { listPosts, localizePage } from "@/lib/community/data";
import { MemberPage, PostCard } from "@/components/community/parts";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/**
 * The members' feed (zadanie-5, part 2): newest first, a room switch
 * (All / Home / Shop), the six type filters and a link to the Library.
 * The search covers titles, texts and Tom's answers, so the answered
 * "Look at this" requests work as an archive.
 */
export default async function FeedPage({
  params,
  searchParams,
}: PageProps<"/[locale]/community/feed">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireMember(locale);
  if (PLACEHOLDER_NAME.test(viewer.profile.display_name)) {
    return redirect({ href: "/community/profile?welcome=1", locale });
  }
  const query = await searchParams;
  const room: Room | undefined = isRoom(one(query.room)) ? (one(query.room) as Room) : undefined;
  const type: PostType | undefined = isPostType(one(query.type))
    ? (one(query.type) as PostType)
    : undefined;
  const q = one(query.q)?.trim().slice(0, 60) || undefined;
  const page = Math.max(1, Number.parseInt(one(query.page) ?? "1", 10) || 1);

  const t = await getTranslations("community");
  const { items, hasMore } = await listPosts({ room, type, q, page });
  const texts = await localizePage(locale, { posts: items.map((item) => item.post) });

  const href = (next: { room?: Room | null; type?: PostType | null; page?: number }) => {
    const params: Record<string, string> = {};
    const nextRoom = next.room === null ? undefined : (next.room ?? room);
    const nextType = next.type === null ? undefined : (next.type ?? type);
    if (nextRoom) params.room = nextRoom;
    if (nextType) params.type = nextType;
    if (q) params.q = q;
    if (next.page && next.page > 1) params.page = String(next.page);
    return { pathname: "/community/feed", query: params };
  };
  const tab = (active: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center border-2 border-ink px-3 text-center text-[13px] font-bold uppercase tracking-[0.06em] ${active ? "bg-ink text-white" : "bg-white text-ink hover:bg-brand focus-visible:bg-brand"}`;
  const chip = (active: boolean) =>
    `flex min-h-11 flex-none items-center whitespace-nowrap border-2 px-3 label-mono font-bold ${active ? "border-ink bg-ink text-white" : "border-ink bg-white text-ink hover:bg-brand focus-visible:bg-brand"}`;

  return (
    <MemberPage current="feed">
      <h1 className="sr-only">{t("feed.title")}</h1>

      <nav aria-label={t("feed.rooms")} className="flex">
        <Link href={href({ room: null })} aria-current={!room ? "true" : undefined} className={tab(!room)}>
          {t("feed.all")}
        </Link>
        {(["home", "shop"] as const).map((value) => (
          <Link
            key={value}
            href={href({ room: value })}
            aria-current={room === value ? "true" : undefined}
            className={`-ml-0.5 ${tab(room === value)}`}
          >
            {t(`rooms.${value}`)}
          </Link>
        ))}
      </nav>

      <nav
        aria-label={t("feed.types")}
        className="mt-4 flex gap-2 overflow-x-auto pb-2"
      >
        <Link href={href({ type: null })} aria-current={!type ? "true" : undefined} className={chip(!type)}>
          {t("feed.allTypes")}
        </Link>
        {POST_TYPES.map((value) => (
          <Link
            key={value}
            href={href({ type: value })}
            aria-current={type === value ? "true" : undefined}
            className={chip(type === value)}
          >
            {t(`types.${typeKey(value)}`)}
          </Link>
        ))}
        <Link
          href="/community/library"
          className="flex min-h-11 flex-none items-center whitespace-nowrap px-3 label-mono font-bold underline decoration-brand decoration-2 underline-offset-4"
        >
          {t("nav.library")}
        </Link>
      </nav>

      <form action="" method="get" role="search" className="mt-4 flex gap-2">
        {room && <input type="hidden" name="room" value={room} />}
        {type && <input type="hidden" name="type" value={type} />}
        <label htmlFor="community-search" className="sr-only">
          {t("feed.search")}
        </label>
        <input
          id="community-search"
          type="search"
          name="q"
          defaultValue={q ?? ""}
          maxLength={60}
          placeholder={t("feed.search")}
          className="h-12 min-w-0 flex-1 border-2 border-ink bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted"
        />
        <button type="submit" className="btn btn-secondary h-12">
          {t("feed.searchButton")}
        </button>
      </form>

      <div className="mt-2 border-t-2 border-ink">
        {items.length === 0 ? (
          <p className="py-10 text-[17px] leading-[1.55] text-ink-soft">
            {q ? t("feed.noResults") : t("feed.empty")}
          </p>
        ) : (
          items.map((item) => <PostCard key={item.post.id} item={item} texts={texts} />)
        )}
      </div>

      {(page > 1 || hasMore) && (
        <nav aria-label={t("feed.pages")} className="mt-6 flex justify-between gap-4">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className="btn btn-secondary">
              {t("feed.newer")}
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={href({ page: page + 1 })} className="btn btn-secondary">
              {t("feed.older")}
            </Link>
          )}
        </nav>
      )}
    </MemberPage>
  );
}
