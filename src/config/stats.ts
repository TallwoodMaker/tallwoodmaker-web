import type { Platform } from "./social";

/**
 * The numbers shown on the site, in one place: the homepage proof strip,
 * /for-brands, /collaborate and the ad landing pages all read from here.
 *
 * `null` hides a stat entirely. Never put a guessed number here, and when
 * you change a value, move `asOf` to the month the new numbers are from:
 * it is shown next to them as "as of <month year>".
 */
export const STATS: {
  /** The month the numbers below were last checked. */
  asOf: { year: number; month: number };
  /** Followers per platform; the site shows the sum. */
  followers: Record<Platform, number> | null;
  /** `platform`: where the views were counted; null = not stated. */
  monthlyViews: { value: number; platform: Platform | null } | null;
  /** Years building for paying clients. */
  years: number | null;
  workshopM2: number | null;
} = {
  // Numbers as given by Tom on 2026-10-29, confirmed 2026-12-07 and 2026-12-16.
  asOf: { year: 2026, month: 12 },
  followers: { instagram: 12600, tiktok: 10500, youtube: 1217 },
  // TODO(Tom): which platform are the 3M monthly views on?
  monthlyViews: { value: 3000000, platform: null },
  years: 15,
  workshopM2: 900,
};

/** Followers on all platforms together, or null when not set. */
export function totalFollowers(): number | null {
  return STATS.followers
    ? Object.values(STATS.followers).reduce((sum, count) => sum + count, 0)
    : null;
}

/** `asOf` in the visitor's language, e.g. "October 2026". */
export function formatStatsAsOf(locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(STATS.asOf.year, STATS.asOf.month - 1, 1)));
}
