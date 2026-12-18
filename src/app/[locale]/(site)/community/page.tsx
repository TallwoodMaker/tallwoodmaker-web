import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import CommunityWaitlistForm from "@/components/site/CommunityWaitlistForm";
import { YellowTag } from "@/components/site/blocks";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/community">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.community" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/community",
    title: t("title"),
    description: t("description"),
  });
}

export default async function CommunityPage({
  params,
}: PageProps<"/[locale]/community">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Community />;
}

const MEMBERS = ["ask", "live", "plans"] as const;

/**
 * The members' community isn't open yet: this page only collects emails
 * (leads.community_waitlist). No price and no date until they exist.
 * Premium (/premium) stays as it is, hidden from the menu.
 */
function Community() {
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
