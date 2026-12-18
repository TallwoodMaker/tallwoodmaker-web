import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { COMMUNITY_OPEN } from "@/lib/config";
import { COMMUNITY, POST_TYPES, typeKey } from "@/config/community";
import { formatPrice } from "@/lib/format";
import { getViewer } from "@/lib/community/access";
import { foundingSeatsLeft } from "@/lib/community/billing";
import { listPublicPosts } from "@/lib/community/data";
import { localize, shownKey } from "@/lib/community/translate";
import CommunityWaitlistForm from "@/components/site/CommunityWaitlistForm";
import { YellowTag } from "@/components/site/blocks";
import { TomTag, TypeTag } from "@/components/community/parts";
import Translated from "@/components/community/Translated";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/community">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.community" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/community",
    title: COMMUNITY_OPEN ? t("openTitle") : t("title"),
    description: COMMUNITY_OPEN ? t("openDescription") : t("description"),
  });
}

export default async function CommunityPage({
  params,
}: PageProps<"/[locale]/community">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // The switch (src/lib/config.ts). Off: the waitlist page, exactly as before.
  if (!COMMUNITY_OPEN) return <Waitlist />;

  const viewer = await getViewer();
  if (viewer.isMember) return redirect({ href: "/community/feed", locale });
  return <Sales locale={locale} signedIn={!!viewer.user} />;
}

const MEMBERS = ["ask", "live", "plans"] as const;

/**
 * The members' community isn't open yet: this page only collects emails
 * (leads.community_waitlist). No price and no date until they exist.
 */
function Waitlist() {
  const t = useTranslations("community");

  return (
    <>
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] nav:items-end">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <YellowTag>{t("label")}</YellowTag>
          <h1>{t("title")}</h1>
          <p className="max-w-[600px] text-[19px] leading-[1.55] text-ink-soft">
            {t("text")}
          </p>
        </div>
        <CommunityWaitlistForm />
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex flex-col gap-10">
          <h2>{t("membersTitle")}</h2>
          <ul className="grid gap-x-8 gap-y-10 nav:grid-cols-3">
            {MEMBERS.map((key) => (
              <li
                key={key}
                className="flex flex-col gap-3 border-t-2 border-ink pt-5"
              >
                <h3 className="font-display text-[24px] leading-[1.15]">
                  {t(`members.${key}.title`)}
                </h3>
                <p className="text-[17px] leading-[1.55] text-ink-soft">
                  {t(`members.${key}.text`)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

/**
 * The sales page of the open community (zadanie-5, part 1). The seats
 * number comes from the database; the sample posts are the ones marked
 * "show on public page" in the admin, and the section is left out while
 * there are none.
 */
async function Sales({ locale, signedIn }: { locale: string; signedIn: boolean }) {
  const t = await getTranslations("community.sales");
  const tt = await getTranslations("community.types");
  const [seats, samples] = await Promise.all([
    foundingSeatsLeft().catch(() => null),
    listPublicPosts(),
  ]);
  const shown = await localize(
    samples.flatMap((post) => [
      { entity: "post", id: post.id, field: "title", text: post.title, lang: post.lang },
      { entity: "post", id: post.id, field: "body", text: post.body, lang: post.lang },
    ]),
    locale
  );
  const founding = seats === null || seats > 0;
  const foundingPrice = formatPrice(locale, COMMUNITY.foundingPriceEur);
  const standardPrice = formatPrice(locale, COMMUNITY.standardPriceEur);

  return (
    <>
      <section className="container-page section-px grid gap-x-16 gap-y-10 pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)] nav:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] nav:items-end">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <YellowTag>{t("label")}</YellowTag>
          <h1>{t("title")}</h1>
          <p className="max-w-[600px] text-[19px] leading-[1.55] text-ink-soft">
            {t("text")}
          </p>
        </div>

        <div className="flex flex-col gap-5 border-2 border-ink p-[clamp(20px,3vw,32px)]">
          {founding ? (
            <>
              <p className="label-mono font-bold">{t("founding")}</p>
              <p className="font-display text-[clamp(26px,3.4vw,36px)] font-bold leading-[1.1] tracking-[-0.02em]">
                {t("priceFounding", { price: foundingPrice })}
              </p>
              {seats !== null && (
                <p className="border-l-4 border-brand pl-3 text-[17px] font-bold">
                  {t("seatsLeft", { count: seats, total: COMMUNITY.foundingSeats })}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="label-mono font-bold">{t("member")}</p>
              <p className="font-display text-[clamp(26px,3.4vw,36px)] font-bold leading-[1.1] tracking-[-0.02em]">
                {t("priceStandard", { price: standardPrice })}
              </p>
            </>
          )}
          <Link href="/community/join" className="btn btn-yellow h-[56px] w-full text-[16px]">
            {t("join")}
          </Link>
          <p className="text-[15px] leading-[1.5] text-ink-soft">
            {founding ? t("then", { price: standardPrice }) : t("cancelAnytime")}
          </p>
          {!signedIn && (
            <p className="text-[14px] text-ink-muted">
              <Link href="/community/join" className="font-bold text-ink link-action">
                {t("signIn")}
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex flex-col gap-10">
          <h2>{t("insideTitle")}</h2>
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 nav:grid-cols-3">
            {POST_TYPES.map((type) => (
              <li key={type} className="flex flex-col gap-3 border-t-2 border-ink pt-5">
                <h3 className="font-display text-[24px] leading-[1.15]">
                  {tt(typeKey(type))}
                </h3>
                <p className="text-[17px] leading-[1.55] text-ink-soft">
                  {t(`blocks.${typeKey(type)}`)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex flex-col gap-10">
          <h2>{t("roomsTitle")}</h2>
          <ul className="grid gap-x-8 gap-y-8 nav:grid-cols-2">
            {(["home", "shop"] as const).map((room) => (
              <li key={room} className="flex flex-col gap-3 border-2 border-ink p-[clamp(20px,3vw,32px)]">
                <h3 className="font-display text-[28px] leading-[1.1]">
                  {t(`rooms.${room}.title`)}
                </h3>
                <p className="text-[17px] leading-[1.55] text-ink-soft">
                  {t(`rooms.${room}.text`)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-line">
        <div className="container-page section-px section-py flex max-w-[820px] flex-col gap-5">
          <h2>{t("languageTitle")}</h2>
          <p className="text-[19px] leading-[1.55] text-ink-soft">{t("languageText")}</p>
        </div>
      </section>

      {samples.length > 0 && (
        <section className="section-line">
          <div className="container-page section-px section-py flex flex-col gap-10">
            <h2>{t("samplesTitle")}</h2>
            <ul className="grid gap-x-8 gap-y-10 nav:grid-cols-3">
              {samples.map((post) => {
                const body = shown.get(shownKey("post", post.id, "body")) ?? { text: post.body };
                const cut = (text: string) =>
                  text.length > 420 ? `${text.slice(0, 420).trimEnd()}…` : text;
                return (
                  <li key={post.id} className="flex flex-col gap-3 border-t-2 border-ink pt-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <TypeTag type={post.type} />
                      {post.author?.is_tom && <TomTag />}
                    </div>
                    <Translated
                      as="h3"
                      shown={shown.get(shownKey("post", post.id, "title")) ?? { text: post.title }}
                      className="font-display text-[22px] leading-[1.2]"
                    />
                    <Translated
                      as="p"
                      shown={{
                        ...body,
                        text: cut(body.text),
                        original: body.original === undefined ? undefined : cut(body.original),
                      }}
                      className="text-[16px] leading-[1.55] text-ink-soft"
                    />
                    {!post.author?.is_tom && post.author && (
                      <p className="text-[14px] font-bold">{post.author.display_name}</p>
                    )}
                  </li>
                );
              })}
            </ul>
            <div>
              <Link href="/community/join" className="btn btn-primary h-[52px]">
                {t("join")}
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
