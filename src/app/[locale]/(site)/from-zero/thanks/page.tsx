import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import WaitlistLeadPixel from "@/components/site/WaitlistLeadPixel";
import { LAUNCH_WAITLISTS } from "@/config/launchWaitlists";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/from-zero/thanks">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "zero.thanks" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/from-zero/thanks",
    title: t("metaTitle"),
    noindex: true,
  });
}

/**
 * Where the /from-zero waitlist form sends people
 * (/from-zero/thanks?l=<offer token>&new=1): confirmation of the signup.
 */
export default async function FromZeroThanksPage({
  params,
  searchParams,
}: PageProps<"/[locale]/from-zero/thanks">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("zero.thanks");
  const { new: isNew } = await searchParams;

  return (
    <section className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(40px,7vw,72px)]">
      {isNew === "1" && (
        <WaitlistLeadPixel source={LAUNCH_WAITLISTS.zero.source} />
      )}
      <h1 className="text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.08] tracking-[-0.03em]">
        {t("title")}
      </h1>
      <p className="text-[18px] leading-[1.55] text-ink-soft">{t("text")}</p>
    </section>
  );
}
