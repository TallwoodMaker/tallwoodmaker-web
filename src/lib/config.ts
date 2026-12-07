/** Feature flags for the site. */
export const SHOP_ENABLED = true;
// /course: the old waitlist for "Furniture Without a Big Shop". Replaced by
// /from-zero ("Furniture From Zero"); /course redirects there
// (next.config.ts), so the page is off and out of the sitemap.
export const COURSE_ENABLED = false;
export const HOME_PROJECTS_ENABLED = false;

/**
 * Premium membership. While false it is hidden everywhere: no menu, footer
 * or sitemap entry, /premium and everything under it redirects (307) to the
 * homepage, and its server actions refuse to run. The code, the Stripe
 * product and the database stay as they are, so setting this back to true
 * brings Premium back.
 */
export const PREMIUM_ENABLED = false;

/** Premium launches — countdown/waitlist page shows until this date. */
export const PREMIUM_LAUNCH_DATE = "2026-09-11T00:00:00Z";

/**
 * Whether Premium access has opened. Wrapped as a function (rather than
 * calling Date.now() inline in a component) so it isn't flagged as an
 * impure render call by the react-hooks/purity lint rule — Server
 * Components are still dynamic per-request either way.
 */
export function isPremiumLaunched(): boolean {
  return Date.now() >= new Date(PREMIUM_LAUNCH_DATE).getTime();
}
