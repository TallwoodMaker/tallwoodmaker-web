import type { Platform } from "./social";

/**
 * Content of /for-brands that comes from Tom, not from the translations.
 * Empty values hide their section or button: never fill in a guess.
 */

/**
 * "Past collaborations" on /for-brands. The section is hidden while this is
 * empty. `brand` is shown as written; `note` is one optional line about
 * what was done (in English, shown in every language); `url` an optional
 * link to the video or post.
 */
export const PAST_COLLABORATIONS: {
  brand: string;
  note?: string;
  url?: string;
}[] = [];

/**
 * Media kit PDF, e.g. "/downloads/tallwoodmaker-media-kit.pdf" (a file
 * under public/). The button is hidden while this is null.
 */
export const MEDIA_KIT_URL: string | null = null;

/** Where brand inquiries from the form on /for-brands are sent. */
export const BRAND_INQUIRY_EMAIL = "tom@tallwoodmaker.com";

/** Profiles linked from the per-platform numbers on /for-brands. */
export const PLATFORM_URLS: Record<Platform, string> = {
  instagram: "https://www.instagram.com/tallwoodmaker",
  tiktok: "https://www.tiktok.com/@tallwoodmaker",
  youtube: "https://www.youtube.com/@tallwoodmaker",
};

/** The AI account, linked from "AI in the shop". */
export const AI_INSTAGRAM = {
  handle: "@tallwoodmaker.ai",
  url: "https://www.instagram.com/tallwoodmaker.ai/",
};
