/**
 * TallWoodMaker Community: prices, limits and the fixed lists (post types,
 * rooms) used by the pages, the actions and the admin.
 */
export const COMMUNITY = {
  /** The first 100 paying members keep the founding price while they stay. */
  foundingSeats: 100,
  foundingPriceEur: 6,
  standardPriceEur: 9,
  /**
   * Stripe product "TallWoodMaker Community" with two monthly prices. Each
   * exists once per Stripe mode; the one matching STRIPE_SECRET_KEY is
   * used. While a live id is null, checkout is refused on the live site.
   */
  stripe: {
    founding: {
      test: "price_1UnxReCa2aoiD18oIjcpODHq",
      live: "price_1Uo027Ca2aoiD18omIag4MPI" as string | null,
    },
    standard: {
      test: "price_1UnxReCa2aoiD18oZEgKP9cR",
      live: "price_1Uo028Ca2aoiD18oxGWfCS07" as string | null,
    },
  },
  maxPhotos: 6,
  /** Per photo, before the server makes it smaller. */
  maxPhotoBytes: 8 * 1024 * 1024,
  /** PDF attachments (plans, drawings, quotes). */
  maxPdfBytes: 20 * 1024 * 1024,
  /** Longest side of a stored photo, in pixels. */
  photoMaxSide: 1800,
  postsPerDay: 5,
  commentsPerDay: 50,
  /** Default for "Look at this" requests per member and calendar month. */
  lookAtThisPerMonth: 1,
  feedPageSize: 15,
} as const;

export const POST_TYPES = [
  "from_the_job",
  "build_of_the_month",
  "look_at_this",
  "price_this_job",
  "what_went_wrong",
  "members_builds",
] as const;
export type PostType = (typeof POST_TYPES)[number];

/** Types a member can post; the rest are Tom's. */
export const MEMBER_POST_TYPES = ["members_builds", "look_at_this"] as const;
export type MemberPostType = (typeof MEMBER_POST_TYPES)[number];

export const ROOMS = ["home", "shop"] as const;
export type Room = (typeof ROOMS)[number];

/** Message key part for a type: from_the_job -> fromTheJob. */
export function typeKey(type: PostType): string {
  return type.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function isPostType(value: unknown): value is PostType {
  return POST_TYPES.includes(value as PostType);
}

export function isRoom(value: unknown): value is Room {
  return ROOMS.includes(value as Room);
}
