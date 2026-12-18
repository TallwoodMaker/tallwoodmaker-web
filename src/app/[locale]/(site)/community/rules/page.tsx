import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { COMMUNITY_OPEN } from "@/lib/config";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { getViewer } from "@/lib/community/access";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/community/rules">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "community.rules" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/community/rules",
    title: t("title"),
    description: t("intro"),
    noindex: !COMMUNITY_OPEN,
  });
}

const RULES = [
  "civil",
  "ads",
  "own",
  "safety",
  "advice",
  "private",
  "language",
  "moderation",
] as const;

/**
 * Community rules (zadanie-5, part 10). Readable before joining; while
 * the community is closed only the owner sees it.
 */
export default async function RulesPage({
  params,
}: PageProps<"/[locale]/community/rules">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!COMMUNITY_OPEN) {
    const viewer = await getViewer();
    if (!viewer.isAdmin) return redirect({ href: "/community", locale });
  }
  const t = await getTranslations("community.rules");

  return (
    <section className="container-page section-px pb-[clamp(48px,7vw,96px)] pt-[clamp(40px,6vw,80px)]">
      <div className="mx-auto flex max-w-[760px] flex-col gap-8">
        <h1 className="text-[clamp(32px,5vw,52px)]">{t("title")}</h1>
        <p className="text-[19px] leading-[1.55] text-ink-soft">{t("intro")}</p>
        <ol className="flex flex-col">
          {RULES.map((rule, index) => (
            <li key={rule} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-t-2 border-ink py-5">
              <span aria-hidden="true" className="label-mono pt-1.5 font-bold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="text-[22px] leading-[1.2]">{t(`items.${rule}.title`)}</h2>
                <p className="text-[17px] leading-[1.55] text-ink-soft">
                  {t(`items.${rule}.text`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-[16px] leading-[1.55]">
          {t.rich("contact", {
            link: (chunks) => (
              <Link href="/contact" className="font-bold link-action">
                {chunks}
              </Link>
            ),
          })}
        </p>
        <p>
          <Link href="/community" className="text-[15px] font-bold link-action">
            {t("back")}
          </Link>
        </p>
      </div>
    </section>
  );
}
