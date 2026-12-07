import { PREMIUM_ENABLED } from "@/lib/config";

const ALL_NAV_LINKS = [
  { href: "/", key: "start" },
  { href: "/build-at-home", key: "buildAtHome" },
  { href: "/own-shop", key: "ownShop" },
  { href: "/shop", key: "plans" },
  { href: "/videos", key: "videos" },
  { href: "/premium", key: "premium" },
  { href: "/about", key: "about" },
] as const;

/**
 * The starter list form on the homepage (LeadForm with this id). The "Free
 * download" banner and the "Get the free list" buttons go straight to it.
 */
export const STARTER_FORM_ID = "starter-list";
export const STARTER_FORM_HREF = `/#${STARTER_FORM_ID}`;

/** Main navigation, in order. `key` is the message key under `nav`. */
export const NAV_LINKS = ALL_NAV_LINKS.filter(
  (link) => PREMIUM_ENABLED || link.href !== "/premium"
);
