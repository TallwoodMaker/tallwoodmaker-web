import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import LaunchWaitlistForm from "@/components/site/LaunchWaitlistForm";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/ai">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.ai" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/ai",
    title: t("title"),
    description: t("description"),
  });
}

/**
 * Waitlist page for the course "AI for Woodworkers" (opens January 2027).
 * The form sends the 10 prompts by email and forwards to /ai/thanks.
 */
export default async function AiPage({ params }: PageProps<"/[locale]/ai">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Ai />;
}

function Ai() {
  const t = useTranslations("ai");
  const tf = useTranslations("waitlistForm");
  const tb = useTranslations("forBrands");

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
          <LaunchWaitlistForm waitlist="ai" courseName={t("name")} />
          <p className="text-[16px] font-semibold leading-[1.5]">
            {tf("perk")}
          </p>
        </div>
      </section>

      <section className="container-page section-px max-w-[860px] py-[clamp(40px,6vw,64px)]">
        <div className="flex flex-col gap-3 rounded-[14px] border border-border bg-white p-[clamp(20px,4vw,32px)]">
          <h2 className="text-[clamp(22px,2.6vw,28px)] font-bold leading-[1.1] tracking-[-0.02em]">
            {t("brands.title")}
          </h2>
          <p className="text-[16px] leading-[1.55] text-ink-soft">
            {t("brands.text")}
          </p>
          <Link
            href="/for-brands"
            className="inline-flex min-h-11 items-center self-start font-semibold text-ink underline underline-offset-4 hover:text-ink"
          >
            {tb("title")} →
          </Link>
        </div>
      </section>
    </>
  );
}
