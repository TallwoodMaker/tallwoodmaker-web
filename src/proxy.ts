import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { BOT_UA } from "@/lib/bots";
import { isAdmin } from "@/lib/admin";
import { PREMIUM_ENABLED } from "@/lib/config";
import { OWNER_COOKIE, OWNER_COOKIE_MAX_AGE } from "@/config/owner";

const intlMiddleware = createIntlMiddleware(routing);

// Search engines get the URL they asked for: no Accept-Language/cookie
// redirects, so /shop is always indexed as English and /de/shop as German.
const crawlerMiddleware = createIntlMiddleware({
  ...routing,
  localeDetection: false,
});

// English-only pages: the paid-ad landing pages (/free/...) and the course
// waitlist (/course). They are never redirected by browser language or the
// language cookie, and a prefixed URL (/de/free/...) goes back to English.
const ENGLISH_ONLY = /^\/(free|course)(\/|$)/;
const OTHER_LOCALES = routing.locales
  .filter((locale) => locale !== routing.defaultLocale)
  .join("|");
const PREFIXED_ENGLISH_ONLY = new RegExp(
  "^/(?:" + OTHER_LOCALES + ")(/(?:free|course)(?:/.*)?)$"
);

// While Premium is switched off, /premium and everything under it (in any
// language) goes to the homepage of that language.
const PREMIUM_PATH = new RegExp(
  "^(?:/(" + routing.locales.join("|") + "))?/premium(?:/.*)?$"
);

/**
 * Two jobs on every page request:
 * 1. Refreshes the Supabase auth session cookie. Server Components can only
 *    read cookies, not write them, so without this the session would
 *    silently expire instead of refreshing.
 * 2. Resolves the locale (next-intl): rewrites unprefixed English URLs to
 *    /en/..., and redirects first-time visitors to their browser language.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefixed = pathname.match(PREFIXED_ENGLISH_ONLY);
  if (prefixed) {
    const url = request.nextUrl.clone();
    url.pathname = prefixed[1];
    return NextResponse.redirect(url, 307);
  }

  if (!PREMIUM_ENABLED) {
    const premium = pathname.match(PREMIUM_PATH);
    if (premium) {
      const locale = premium[1];
      const url = request.nextUrl.clone();
      url.pathname =
        locale && locale !== routing.defaultLocale ? `/${locale}` : "/";
      url.search = "";
      return NextResponse.redirect(url, 307);
    }
  }

  let refreshedCookies: {
    name: string;
    value: string;
    options: CookieOptions;
  }[] = [];
  let refreshHeaders: Record<string, string> = {};

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Updating request.cookies also rewrites the request's Cookie
          // header, which next-intl forwards to the page — so Server
          // Components see the refreshed token on this same request.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          refreshedCookies = cookiesToSet;
          refreshHeaders = headers;
        },
      },
    }
  );

  // Refreshes the token if expired; required for Server Components to see a
  // valid session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isCrawler = BOT_UA.test(request.headers.get("user-agent") ?? "");
  const response = (
    isCrawler || ENGLISH_ONLY.test(pathname) ? crawlerMiddleware : intlMiddleware
  )(request);

  refreshedCookies.forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options)
  );
  Object.entries(refreshHeaders).forEach(([key, value]) =>
    response.headers.set(key, value)
  );

  // The admin's devices are left out of the dashboard's traffic numbers.
  if (isAdmin(user?.email) && !request.cookies.has(OWNER_COOKIE)) {
    response.cookies.set(OWNER_COOKIE, "1", {
      maxAge: OWNER_COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

  return response;
}

export const config = {
  // Everything except API routes (the Stripe webhook must never be
  // locale-rewritten), Next internals, Vercel internals and static files.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
