// ISO 3166-1 alpha-2 codes offered in the profile.
const COUNTRIES =
  "AD AE AL AM AR AT AU AZ BA BE BG BR BY CA CH CL CN CO CR CY CZ DE DK DO EC EE EG ES FI FR GB GE GR GT HR HU ID IE IL IN IS IT JP KR KZ LI LT LU LV MA MC MD ME MK MT MX MY NL NO NZ PA PE PH PL PT PY RO RS SA SE SG SI SK SM TH TR UA US UY VE VN ZA".split(
    " "
  );

export type CountryOption = { code: string; name: string };

/**
 * The country list in the reader's language, sorted. Built on the server
 * and handed to the form: a browser can name or sort a country differently
 * than the server does, and the page must be the same on both.
 */
export function countryOptions(locale: string): CountryOption[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null;
  }
  return COUNTRIES.map((code) => ({ code, name: names?.of(code) ?? code })).sort(
    (a, b) => a.name.localeCompare(b.name, locale)
  );
}

/** "Polish", "polski"…: a language's name in the reader's language. */
export function languageName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}
