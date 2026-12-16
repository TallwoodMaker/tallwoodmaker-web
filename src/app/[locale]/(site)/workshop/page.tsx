import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import WorkshopWaitlistForm from "./WorkshopWaitlistForm";

const BULLETS = ["forgottenCosts", "hourlyRate", "reserve", "profit"] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/workshop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.workshop" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/workshop",
    title: t("title"),
    description: t("description"),
  });
}

export default async function WorkshopPage({
  params,
}: PageProps<"/[locale]/workshop">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Workshop />;
}

// Waitlist for the "Price a Job With Profit" online workshop. Mobile first:
// most visitors arrive from Instagram on a phone. No prices on this page.
function Workshop() {
  const t = useTranslations("workshop");

  return (
    <section>
      <div className="container-page section-px grid grid-cols-1 items-start gap-10 pb-[clamp(48px,8vw,88px)] pt-[clamp(32px,6vw,72px)] lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
        <div className="flex min-w-0 flex-col gap-6">
          <span className="text-[15px] font-bold">
            {t("label")}
          </span>
          <h1 className="text-[clamp(34px,4.6vw,56px)] font-bold leading-[1.02] tracking-[-0.02em]">
            {t("title")}
          </h1>
          <p className="max-w-[620px] text-[18px] leading-[1.55] sm:text-[19px]">
            {t("subtitle")}
          </p>
          <a
            href="#join"
            className="inline-flex min-h-[52px] items-center justify-center self-stretch bg-brand px-6 text-[17px] font-bold text-ink hover:bg-ink hover:text-cream sm:self-start lg:hidden"
          >
            {t("form.submit")}
          </a>

          <div className="mt-2 flex flex-col gap-4">
            <div className="text-[15px] font-bold">{t("learnTitle")}</div>
            <ul className="flex flex-col border-b border-border">
              {BULLETS.map((key) => (
                <li
                  key={key}
                  className="border-t border-border py-4"
                >
                  <span className="text-[17px] font-bold leading-[1.4]">
                    {t(`bullets.${key}`)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[16px] leading-[1.5] text-ink-muted">
            {t("audience")}
          </p>
        </div>

        <div
          id="join"
          className="scroll-mt-4 border border-border bg-white p-[clamp(24px,5vw,32px)] text-ink lg:sticky lg:top-6"
        >
          <WorkshopWaitlistForm />
        </div>
      </div>
    </section>
  );
}
