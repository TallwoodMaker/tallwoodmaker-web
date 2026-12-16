import { useLocale, useTranslations } from "next-intl";
import { PLATFORM_LABELS } from "@/config/social";
import { STATS, formatStatsAsOf, totalFollowers } from "@/config/stats";
import { formatProofCount } from "@/lib/format";

/** The stats from src/config/stats.ts as value + label; unset ones skipped. */
export function useProofStats(): { key: string; value: string; label: string }[] {
  const t = useTranslations("home.proof");
  const followers = totalFollowers();
  const views = STATS.monthlyViews;

  return [
    followers !== null && {
      key: "followers",
      value: formatProofCount(followers),
      label: t("followers"),
    },
    views !== null && {
      key: "monthlyViews",
      value: formatProofCount(views.value),
      label: views.platform
        ? t("monthlyViewsOn", { platform: PLATFORM_LABELS[views.platform] })
        : t("monthlyReach"),
    },
    STATS.years !== null && {
      key: "years",
      value: t("yearsValue", { count: STATS.years }),
      label: t("years"),
    },
    STATS.workshopM2 !== null && {
      key: "workshop",
      value: t("workshopValue", { count: STATS.workshopM2 }),
      label: t("workshop"),
    },
  ].filter((s): s is { key: string; value: string; label: string } => !!s);
}

/**
 * The stats in a row, with a small "as of <month year>" under them. Renders
 * nothing when no stat is set. Used on the homepage and /for-brands.
 */
export default function ProofStats() {
  const t = useTranslations("home.proof");
  const locale = useLocale();
  const stats = useProofStats();
  if (stats.length === 0) return null;

  return (
    <div className="container-page section-px flex flex-col gap-4 py-8">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="flex flex-col gap-1 border-t-4 border-brand pt-4"
          >
            <span className="font-display text-[36px] font-bold leading-tight">
              {stat.value}
            </span>
            <span className="text-[14px] text-ink-muted">{stat.label}</span>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-muted">
        {t("asOf", { date: formatStatsAsOf(locale) })}
      </p>
    </div>
  );
}
