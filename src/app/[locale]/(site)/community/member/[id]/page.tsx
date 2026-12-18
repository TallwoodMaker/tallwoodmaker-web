import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireMember } from "@/lib/community/access";
import { getProfile, listPosts, localizePage } from "@/lib/community/data";
import { MemberPage, PostCard, TomTag } from "@/components/community/parts";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** A member's profile: name, country, room and their posts. No messages. */
export default async function MemberProfilePage({
  params,
  searchParams,
}: PageProps<"/[locale]/community/member/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const viewer = await requireMember(locale);
  const profile = await getProfile(id);
  if (!profile) notFound();
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(String(query.page ?? "1"), 10) || 1);
  const t = await getTranslations("community");
  const { items, hasMore } = await listPosts({ authorId: id, page });
  const texts = await localizePage(locale, { posts: items.map((item) => item.post) });
  let country: string | null = null;
  if (profile.country) {
    try {
      country = new Intl.DisplayNames([locale], { type: "region" }).of(profile.country) ?? null;
    } catch {
      country = profile.country;
    }
  }

  return (
    <MemberPage current={viewer.user.id === id ? "profile" : "other"}>
      <header className="flex flex-col gap-3 border-b-2 border-ink pb-6">
        {profile.is_tom && (
          <div>
            <TomTag />
          </div>
        )}
        <h1 className="break-words text-[clamp(28px,4.4vw,44px)] leading-[1.1]">
          {profile.display_name}
        </h1>
        <p className="flex flex-wrap gap-x-4 gap-y-1 label-mono">
          {country && <span>{country}</span>}
          <span>{t(`rooms.${profile.room}`)}</span>
        </p>
        {viewer.user.id === id && (
          <p>
            <Link href="/community/profile" className="text-[15px] font-bold link-action">
              {t("profile.edit")}
            </Link>
          </p>
        )}
      </header>
      <h2 className="sr-only">{t("profile.posts")}</h2>
      {items.length === 0 ? (
        <p className="py-10 text-[17px] text-ink-soft">{t("profile.noPosts")}</p>
      ) : (
        items.map((item) => <PostCard key={item.post.id} item={item} texts={texts} />)
      )}
      {(page > 1 || hasMore) && (
        <nav aria-label={t("feed.pages")} className="mt-6 flex justify-between gap-4">
          {page > 1 ? (
            <Link
              href={{ pathname: `/community/member/${id}`, query: page > 2 ? { page: String(page - 1) } : {} }}
              className="btn btn-secondary"
            >
              {t("feed.newer")}
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link
              href={{ pathname: `/community/member/${id}`, query: { page: String(page + 1) } }}
              className="btn btn-secondary"
            >
              {t("feed.older")}
            </Link>
          )}
        </nav>
      )}
    </MemberPage>
  );
}
