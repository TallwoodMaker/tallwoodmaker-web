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

/** Main navigation, in order. `key` is the message key under `nav`. */
export const NAV_LINKS = ALL_NAV_LINKS.filter(
  (link) => PREMIUM_ENABLED || link.href !== "/premium"
);
