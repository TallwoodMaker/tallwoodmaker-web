import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireMember } from "@/lib/community/access";
import { listPartnerCodes } from "@/lib/community/data";
import { listPublishedContent } from "@/lib/premiumContent";
import { renderMarkdown } from "@/lib/markdown";
import { MemberPage } from "@/components/community/parts";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The Library (zadanie-5, part 8): the members' bonuses (full build
 * videos, PDF plans, articles) and partner discount codes. Everything
 * here comes from the admin: the bonuses from the content list that was
 * there before the community, the codes from "Partner codes". Nothing is
 * made up; an empty list shows as empty.
 */
export default async function LibraryPage({
  params,
}: PageProps<"/[locale]/community/library">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireMember(locale);
  const t = await getTranslations("community.library");
  const [entries, codes] = await Promise.all([
    listPublishedContent().catch(() => []),
    listPartnerCodes(),
  ]);
  const active = codes.filter((code) => code.active);
  const groups = [
    { key: "videos", items: entries.filter((entry) => entry.content_type === "video") },
    { key: "plans", items: entries.filter((entry) => entry.content_type === "plan_download") },
    {
      key: "articles",
      items: entries.filter(
        (entry) => entry.content_type === "article" || entry.content_type === "announcement"
      ),
    },
  ] as const;

  return (
    <MemberPage current="library">
      <h1 className="mb-3 text-[clamp(28px,4.4vw,44px)] leading-[1.1]">{t("title")}</h1>
      <p className="mb-10 max-w-[640px] text-[17px] leading-[1.55] text-ink-soft">{t("text")}</p>

      {groups.map((group) => (
        <section key={group.key} className="mb-12 flex flex-col gap-5 border-t-2 border-ink pt-5">
          <h2 className="text-[clamp(22px,3vw,28px)] leading-[1.15]">{t(`groups.${group.key}`)}</h2>
          {group.items.length === 0 ? (
            <p className="text-[16px] text-ink-muted">{t("empty")}</p>
          ) : (
            <ul className="flex flex-col gap-8">
              {group.items.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-3">
                  <h3 className="text-[20px] leading-[1.2]">{entry.title}</h3>
                  {entry.description && (
                    <p className="text-[16px] leading-[1.55] text-ink-soft">{entry.description}</p>
                  )}
                  {entry.content_type === "video" && entry.video_embed_url && (
                    <div className="relative aspect-video bg-ink">
                      <iframe
                        src={entry.video_embed_url}
                        title={entry.title}
                        loading="lazy"
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full border-0"
                      />
                    </div>
                  )}
                  {entry.content_type === "plan_download" && entry.file_url && (
                    <div>
                      <a
                        href={entry.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                      >
                        {t("download")}
                      </a>
                    </div>
                  )}
                  {(entry.content_type === "article" || entry.content_type === "announcement") &&
                    entry.body_markdown && (
                      <details className="border-y border-ink">
                        <summary className="flex min-h-12 cursor-pointer items-center text-[15px] font-bold">
                          {t("read")}
                        </summary>
                        <div
                          className="pb-5 text-[16px] leading-[1.6] [&_a]:underline [&_h1]:mt-5 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:font-semibold [&_img]:my-4 [&_img]:max-w-full [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc"
                          // Safe: renderMarkdown is markdown-it with html:false,
                          // so raw HTML in the text is escaped, never run.
                          dangerouslySetInnerHTML={{ __html: renderMarkdown(entry.body_markdown) }}
                        />
                      </details>
                    )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="flex flex-col gap-5 border-t-2 border-ink pt-5">
        <h2 className="text-[clamp(22px,3vw,28px)] leading-[1.15]">{t("groups.codes")}</h2>
        {active.length === 0 ? (
          <p className="text-[16px] text-ink-muted">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col">
            {active.map((code) => (
              <li key={code.id} className="flex flex-col gap-2 border-b border-ink py-4">
                <h3 className="text-[20px] leading-[1.2]">{code.partner}</h3>
                <p className="text-[16px] leading-[1.55] text-ink-soft">{code.description}</p>
                <p className="flex flex-wrap items-center gap-3">
                  <code className="border-2 border-ink bg-brand px-3 py-1.5 font-mono text-[16px] font-bold">
                    {code.code}
                  </code>
                  {code.url && (
                    <a
                      href={code.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-[15px] font-bold link-action"
                    >
                      {t("openShop")}
                    </a>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MemberPage>
  );
}
