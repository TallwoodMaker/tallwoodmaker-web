import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatLongDate, formatPrice } from "@/lib/format";
import { requireMember } from "@/lib/community/access";
import { getPost, localizePage, type Texts } from "@/lib/community/data";
import type { Comment } from "@/lib/community/types";
import {
  AuthorLine,
  FileList,
  MemberPage,
  PhotoGrid,
  TypeTag,
  VideoBlock,
} from "@/components/community/parts";
import Translated from "@/components/community/Translated";
import CommentForm from "@/components/community/CommentForm";
import ItemActions from "@/components/community/ItemActions";
import GuessForm from "@/components/community/GuessForm";
import GuessChart from "@/components/community/GuessChart";
import BuildForm from "@/components/community/BuildForm";

export const metadata: Metadata = { robots: { index: false, follow: false } };

function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** A labelled block of text, e.g. "What happened". */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-ink pt-4">
      <h2 className="label-mono font-bold">{label}</h2>
      {children}
    </div>
  );
}

async function CommentItem({
  comment,
  texts,
  userId,
  isAdmin,
  reply,
}: {
  comment: Comment;
  texts: Texts;
  userId: string;
  isAdmin: boolean;
  reply?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <AuthorLine author={comment.author} date={comment.created_at} />
      <Translated
        shown={texts("comment", comment.id, "body")}
        className="text-[17px] leading-[1.55]"
      />
      <div className="flex flex-wrap items-center gap-x-5">
        {reply}
        <ItemActions
          kind="comment"
          id={comment.id}
          canDelete={comment.author_id === userId || isAdmin}
        />
      </div>
    </div>
  );
}

export default async function PostPage({
  params,
}: PageProps<"/[locale]/community/post/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const viewer = await requireMember(locale);
  const bundle = await getPost(id, viewer.user.id);
  if (!bundle) notFound();
  const { post, comments, media, videos, builds, myGuess, guesses } = bundle;

  const t = await getTranslations("community");
  const texts = await localizePage(locale, {
    posts: [post],
    comments,
    builds,
    videos,
  });
  const text = (field: string) => texts("post", post.id, field);
  const video = (purpose: "post" | "answer" | "reveal") =>
    videos.find((item) => item.purpose === purpose);
  const withRole = (...roles: string[]) => media.filter((item) => roles.includes(item.role));

  const mine = post.author_id === viewer.user.id;
  const postVideo = video("post");
  const answerVideo = video("answer");
  const revealVideo = video("reveal");
  const reveal = post.revealed_at ? post.fields.reveal : undefined;
  const myBuild = builds.some((build) => build.author_id === viewer.user.id);
  const roots = comments.filter((comment) => !comment.parent_id);
  const replies = (parent: string) =>
    comments.filter((comment) => comment.parent_id === parent);
  const body = "text-[18px] leading-[1.6]";

  return (
    <MemberPage current="other">
      <p className="mb-5">
        <Link
          href="/community/feed"
          className="inline-flex min-h-11 items-center text-[14px] font-bold underline decoration-brand decoration-2 underline-offset-4"
        >
          ← {t("post.back")}
        </Link>
      </p>

      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-3">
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
            {post.hidden && <span className="label-mono">{t("post.hidden")}</span>}
          </div>
          <Translated
            as="h1"
            shown={text("title")}
            className="text-[clamp(28px,4.4vw,44px)] leading-[1.1]"
          />
          <AuthorLine author={post.author} date={post.created_at} room={post.room} />
        </header>

        {postVideo && (
          <VideoBlock video={postVideo} transcript={texts("video", postVideo.id, "transcript")} />
        )}

        {post.type === "build_of_the_month" && post.fields.deadline && (
          <p className="border-l-4 border-brand pl-4 text-[17px] font-bold">
            {t("build.deadline", { date: formatLongDate(locale, post.fields.deadline) })}
          </p>
        )}

        <Translated shown={text("body")} className={body} />

        {post.type === "what_went_wrong" && (
          <div className="flex flex-col gap-6">
            {(["happened", "cost", "today"] as const).map((field) =>
              post.fields[field] ? (
                <Field key={field} label={t(`wrong.${field}`)}>
                  <Translated shown={text(field)} className={body} />
                </Field>
              ) : null
            )}
          </div>
        )}

        {post.type === "price_this_job" && (
          <dl className="grid gap-x-8 gap-y-4 border-t-2 border-ink pt-4 sm:grid-cols-3">
            {post.fields.dimensions && (
              <div className="flex flex-col gap-1">
                <dt className="label-mono font-bold">{t("price.dimensions")}</dt>
                <dd>
                  <Translated shown={text("dimensions")} className="text-[17px] leading-[1.5]" />
                </dd>
              </div>
            )}
            {post.fields.material && (
              <div className="flex flex-col gap-1">
                <dt className="label-mono font-bold">{t("price.material")}</dt>
                <dd>
                  <Translated shown={text("material")} className="text-[17px] leading-[1.5]" />
                </dd>
              </div>
            )}
            {post.fields.country && (
              <div className="flex flex-col gap-1">
                <dt className="label-mono font-bold">{t("price.country")}</dt>
                <dd className="text-[17px] leading-[1.5]">
                  {/^[A-Z]{2}$/.test(post.fields.country)
                    ? countryName(post.fields.country, locale)
                    : post.fields.country}
                </dd>
              </div>
            )}
          </dl>
        )}

        <PhotoGrid photos={withRole("photo")} />
        <FileList files={withRole("photo", "plan", "cutlist")} />

        {post.type === "price_this_job" && !reveal && (
          <section className="flex flex-col gap-4 border-2 border-ink p-5">
            <h2 className="text-[24px] leading-[1.15]">{t("price.question")}</h2>
            {myGuess === null ? (
              <GuessForm postId={post.id} />
            ) : (
              <>
                <p className="text-[20px] font-bold">
                  {t("price.yourGuessWas", { amount: formatPrice(locale, myGuess) })}
                </p>
                <p className="text-[16px] leading-[1.5] text-ink-soft">{t("price.wait")}</p>
              </>
            )}
          </section>
        )}

        {post.type === "price_this_job" && reveal && (
          <section className="flex flex-col gap-6 border-2 border-ink p-5">
            <h2 className="text-[24px] leading-[1.15]">{t("price.revealTitle")}</h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["cost", reveal.cost_eur],
                  ["asked", reveal.asked_eur],
                  ["left", reveal.left_eur],
                ] as const
              ).map(([key, value]) => (
                <div
                  key={key}
                  className={`flex flex-col gap-1 border-t-4 pt-3 ${key === "asked" ? "border-brand" : "border-ink"}`}
                >
                  <dt className="label-mono font-bold">{t(`price.${key}`)}</dt>
                  <dd className="font-display text-[clamp(26px,3.4vw,34px)] font-bold leading-[1.1] tabular-nums">
                    {formatPrice(locale, value)}
                  </dd>
                </div>
              ))}
            </dl>
            {revealVideo && (
              <VideoBlock
                video={revealVideo}
                transcript={texts("video", revealVideo.id, "transcript")}
              />
            )}
            <Translated shown={text("reveal_text")} className={body} />
            <PhotoGrid photos={withRole("reveal")} />
            {myGuess !== null && (
              <p className="border-l-4 border-brand pl-4 text-[18px] font-bold">
                {t("price.yourGuessWas", { amount: formatPrice(locale, myGuess) })}
              </p>
            )}
            <GuessChart
              guesses={guesses}
              asked={reveal.asked_eur}
              mine={myGuess}
              locale={locale}
              labels={{
                title: t("price.chartTitle", { count: guesses.length }),
                realPrice: t("price.asked"),
                yourGuess: t("price.yourGuess"),
                count: (count) => t("price.guesses", { count }),
                range: (from, to) => t("price.range", { from, to }),
              }}
            />
          </section>
        )}

        {post.type === "look_at_this" && post.status === "answered" && (
          <section className="flex flex-col gap-5 border-2 border-ink p-5">
            <h2 className="flex flex-wrap items-center gap-3 text-[24px] leading-[1.15]">
              {t("look.answerTitle")}
            </h2>
            {answerVideo && (
              <VideoBlock
                video={answerVideo}
                transcript={texts("video", answerVideo.id, "transcript")}
              />
            )}
            <Translated shown={text("answer_body")} className={body} />
            <PhotoGrid photos={withRole("answer")} />
            <FileList files={withRole("answer")} />
            {post.answered_at && (
              <p className="text-[14px] text-ink-muted">
                {formatLongDate(locale, post.answered_at)}
              </p>
            )}
          </section>
        )}
        {post.type === "look_at_this" && post.status === "waiting" && mine && (
          <p className="border-l-4 border-brand pl-4 text-[17px] font-bold">
            {t("look.waitingNote")}
          </p>
        )}

        <ItemActions kind="post" id={post.id} canDelete={mine || viewer.isAdmin} />
      </article>

      {post.type === "build_of_the_month" && (
        <section className="mt-12 flex flex-col gap-6 border-t-2 border-ink pt-8">
          <h2 className="text-[clamp(24px,3.4vw,32px)] leading-[1.15]">
            {t("build.galleryTitle", { count: builds.length })}
          </h2>
          {!myBuild && <BuildForm postId={post.id} />}
          {builds.length === 0 ? (
            <p className="text-[17px] leading-[1.55] text-ink-soft">{t("build.empty")}</p>
          ) : (
            <ul className="flex flex-col">
              {builds.map((build) => (
                <li key={build.id} className="flex flex-col gap-4 border-b-2 border-ink py-6">
                  <AuthorLine author={build.author} date={build.created_at} />
                  <PhotoGrid photos={build.photos} />
                  <Translated shown={texts("build", build.id, "body")} className="text-[17px] leading-[1.55]" />
                  <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {build.time_spent && (
                      <div>
                        <dt className="label-mono font-bold">{t("build.timeSpent")}</dt>
                        <dd>
                          <Translated shown={texts("build", build.id, "time_spent")} className="text-[17px]" />
                        </dd>
                      </div>
                    )}
                    {build.material_cost && (
                      <div>
                        <dt className="label-mono font-bold">{t("build.materialCost")}</dt>
                        <dd>
                          <Translated shown={texts("build", build.id, "material_cost")} className="text-[17px]" />
                        </dd>
                      </div>
                    )}
                    {build.would_change && (
                      <div className="sm:col-span-2">
                        <dt className="label-mono font-bold">{t("build.wouldChange")}</dt>
                        <dd>
                          <Translated shown={texts("build", build.id, "would_change")} className="text-[17px] leading-[1.55]" />
                        </dd>
                      </div>
                    )}
                  </dl>
                  <ItemActions
                    kind="build"
                    id={build.id}
                    canDelete={build.author_id === viewer.user.id || viewer.isAdmin}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="mt-12 flex flex-col gap-6 border-t-2 border-ink pt-8">
        <h2 className="text-[clamp(24px,3.4vw,32px)] leading-[1.15]">
          {post.type === "build_of_the_month"
            ? t("comments.questions", { count: comments.length })
            : t("comments.title", { count: comments.length })}
        </h2>
        {roots.length > 0 && (
          <ul className="flex flex-col">
            {roots.map((comment) => (
              <li key={comment.id} className="flex flex-col gap-4 border-b border-ink py-5">
                <CommentItem
                  comment={comment}
                  texts={texts}
                  userId={viewer.user.id}
                  isAdmin={viewer.isAdmin}
                />
                {replies(comment.id).length > 0 && (
                  <ul className="ml-4 flex flex-col gap-5 border-l-2 border-ink pl-4">
                    {replies(comment.id).map((reply) => (
                      <li key={reply.id}>
                        <CommentItem
                          comment={reply}
                          texts={texts}
                          userId={viewer.user.id}
                          isAdmin={viewer.isAdmin}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <div className="ml-4 pl-4">
                  <CommentForm postId={post.id} parentId={comment.id} compact />
                </div>
              </li>
            ))}
          </ul>
        )}
        <CommentForm postId={post.id} />
      </section>
    </MemberPage>
  );
}
