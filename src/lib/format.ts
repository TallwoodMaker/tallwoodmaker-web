/**
 * Euro price in the visitor's locale: "€33" / "€4.90" in English,
 * "33 €" / "4,90 €" in German, and so on. Whole euros drop the decimals.
 */
export function formatPrice(locale: string, amount: number): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * A day in the visitor's language, e.g. "15 February 2027". Takes a date
 * ("2027-02-15") or a moment ("2027-01-06T23:59:59+01:00"); a moment is
 * shown as the day it falls on in Bratislava.
 */
export function formatLongDate(locale: string, iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Europe/Bratislava",
  }).format(new Date(dateOnly ? `${iso}T12:00:00Z` : iso));
}

/** The same day in short form, e.g. "6 Jan 2027". */
export function formatShortDate(locale: string, iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Europe/Bratislava",
  }).format(new Date(dateOnly ? `${iso}T12:00:00Z` : iso));
}

/**
 * Proof stat rounded *down* with a "+", same in every language:
 * 24317 → "24K+", 2_400_000 → "2M+". Never rounds up, so the number on
 * the site is never higher than the real one.
 */
export function formatProofCount(value: number): string {
  if (value >= 1_000_000) return `${Math.floor(value / 1_000_000)}M+`;
  if (value >= 1_000) return `${Math.floor(value / 1_000)}K+`;
  return `${value}+`;
}
