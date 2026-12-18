import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireMember } from "@/lib/community/access";
import { lookAtThisLeft } from "@/lib/community/data";
import { MemberPage } from "@/components/community/parts";
import PostForm from "@/components/community/PostForm";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * A member's new post: their own build with photos (Members' builds) or a
 * request for Tom to look at a drawing, cut list or quote (Look at this).
 */
export default async function NewPostPage({
  params,
  searchParams,
}: PageProps<"/[locale]/community/new">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireMember(locale);
  const query = await searchParams;
  const type = query.type === "look_at_this" ? "look_at_this" : "members_builds";
  const t = await getTranslations("community");
  const left =
    type === "look_at_this" && !viewer.isAdmin
      ? await lookAtThisLeft(viewer.user.id)
      : undefined;
  const tab = (active: boolean) =>
    `flex min-h-[52px] flex-1 items-center justify-center border-2 border-ink px-3 text-center text-[13px] font-bold uppercase tracking-[0.06em] ${active ? "bg-ink text-white" : "bg-white text-ink hover:bg-brand focus-visible:bg-brand"}`;

  return (
    <MemberPage current="new">
      <h1 className="mb-6 text-[clamp(28px,4.4vw,44px)] leading-[1.1]">{t("new.title")}</h1>
      <nav aria-label={t("new.kind")} className="mb-4 flex">
        <Link
          href="/community/new"
          aria-current={type === "members_builds" ? "true" : undefined}
          className={tab(type === "members_builds")}
        >
          {t("types.membersBuilds")}
        </Link>
        <Link
          href={{ pathname: "/community/new", query: { type: "look_at_this" } }}
          aria-current={type === "look_at_this" ? "true" : undefined}
          className={`-ml-0.5 ${tab(type === "look_at_this")}`}
        >
          {t("types.lookAtThis")}
        </Link>
      </nav>
      <p className="mb-8 max-w-[640px] text-[17px] leading-[1.55] text-ink-soft">
        {type === "look_at_this" ? t("new.lookText") : t("new.buildText")}
      </p>
      <PostForm
        key={type}
        type={type}
        defaultRoom={viewer.profile.room}
        requestsLeft={left}
      />
      {viewer.isAdmin && (
        <p className="mt-10 border-t-2 border-ink pt-5 text-[15px]">
          <Link href="/admin/community/new" className="font-bold link-action">
            Tom: new post in the admin
          </Link>
        </p>
      )}
    </MemberPage>
  );
}
