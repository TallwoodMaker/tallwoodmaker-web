/**
 * The starter list form on the homepage (LeadForm with this id). Links to
 * /#starter-list scroll to it and put the cursor in the email field.
 */
export const STARTER_FORM_ID = "starter-list";
export const STARTER_FORM_HREF = `/#${STARTER_FORM_ID}`;

/**
 * Main navigation, in order. `key` is the message key under `nav`.
 * /community is the waitlist for the members' community; Premium itself
 * stays switched off (PREMIUM_ENABLED in src/lib/config.ts).
 */
export const NAV_LINKS = [
  { href: "/build-at-home", key: "buildAtHome" },
  { href: "/own-shop", key: "ownShop" },
  { href: "/ai", key: "ai" },
  { href: "/community", key: "community" },
  { href: "/shop", key: "shop" },
  { href: "/about", key: "about" },
] as const;
