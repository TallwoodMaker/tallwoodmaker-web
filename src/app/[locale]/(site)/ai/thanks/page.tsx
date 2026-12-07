import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/ai/thanks">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ai.thanks" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/ai/thanks",
    title: t("metaTitle"),
    noindex: true,
  });
}

/**
 * Where the /ai waitlist form sends people
 * (/ai/thanks?l=<offer token>&new=1): confirmation that the email with the
 * 10 prompts is on its way.
 */
export default async function AiThanksPage({
  params,
}: PageProps<"/[locale]/ai/thanks">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("ai.thanks");

  return (
    <section className="container-page section-px flex max-w-[860px] flex-col gap-4 py-[clamp(40px,7vw,72px)]">
      <h1 className="text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.08] tracking-[-0.03em]">
        {t("title")}
      </h1>
    </section>
  );
}
