import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import LaunchWaitlistForm from "@/components/site/LaunchWaitlistForm";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/from-zero">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.zero" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/from-zero",
    title: t("title"),
    description: t("description"),
  });
}

/**
 * Waitlist page for the course "Furniture From Zero" (opens February 2027).
 * The form confirms the signup by email and forwards to /from-zero/thanks.
 * The old /course waitlist redirects here (next.config.ts).
 */
export default async function FromZeroPage({
  params,
}: PageProps<"/[locale]/from-zero">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FromZero />;
}

function FromZero() {
  const t = useTranslations("zero");
  const tf = useTranslations("waitlistForm");

  return (
    <>
      <section className="container-page section-px flex max-w-[860px] flex-col gap-6 py-[clamp(40px,7vw,72px)]">
        <p className="self-start rounded-full bg-ink px-4 py-1.5 text-[13px] font-bold tracking-[0.03em] text-brand">
          {t("name")}
        </p>
        <h1 className="text-[clamp(38px,5.6vw,64px)] font-bold leading-[1.03] tracking-[-0.03em]">
          {t("title")}
        </h1>
        <p className="text-[18px] leading-[1.55] text-ink-soft">{t("sub")}</p>
      </section>

      <section id="waitlist" className="bg-brand">
        <div className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(40px,6vw,64px)]">
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold leading-[1.1] tracking-[-0.02em]">
            {tf("title")}
          </h2>
          <LaunchWaitlistForm waitlist="zero" courseName={t("name")} />
          <p className="text-[16px] font-semibold leading-[1.5]">
            {tf("perk")}
          </p>
        </div>
      </section>
    </>
  );
}
