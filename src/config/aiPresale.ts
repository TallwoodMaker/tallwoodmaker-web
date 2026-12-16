/**
 * Founding member pre-sale of the course "AI for Woodworkers" on /ai.
 *
 * The pre-sale is on only while everything in `getAiPresale`
 * (src/lib/aiPresale.ts) holds: `enabled`, a video, time before `endsAt`,
 * places left, and a Stripe Price in the mode of the configured key. The
 * same check runs on the server when a payment is created. While it is off,
 * /ai is the plain waitlist page.
 *
 * Never put a guessed value here: the number of places and the end of the
 * offer are shown on the page as they are.
 */
export const AI_PRESALE = {
  /** Tom turns this on when the video is ready. */
  enabled: false,
  /**
   * Id of the order in Stripe metadata (product_ids). Not a shop product:
   * it is in neither src/lib/shopProducts.ts nor the menu.
   */
  productId: "ai-course-founding",
  /** leads.source of a buyer who wasn't in `leads` before. */
  leadSource: "ai-presale",
  priceEur: 97,
  /**
   * Founding places. The page shows how many are left. Places aren't
   * reserved during checkout: if two people pay for the last one at the
   * same moment, both orders stand and both get the course (Tom's call).
   */
  seats: 50,
  /** Last moment to buy (Europe/Bratislava, UTC+1 in January). */
  endsAt: "2027-01-06T23:59:59+01:00",
  /** Buyers get access to the full course by this day. */
  deliveryBy: "2027-02-15",
  /**
   * Id of the unlisted YouTube video (the part after "v="). While null, the
   * pre-sale is not shown, even with `enabled: true`.
   */
  videoYoutubeId: null,
  /**
   * €97 one-time, on the course product prod_VlTHObbXlkcdw7 (live) and
   * prod_VlSwklgEFpvjdY (test), both with metadata course=ai, so the AI
   * Toolkit credit codes (src/config/aiToolkit.ts) apply to it.
   */
  stripePriceId: {
    test: "price_1UnHc7Ca2aoiD18ofYS5x8GM",
    live: "price_1UnHc7Ca2aoiD18o99cMkmLG",
  },
  /** The 7 modules, in order: keys of ai.presale.modules.* in messages. */
  modules: [
    "gettingStarted",
    "siteMeasurement",
    "quotesClients",
    "workshop",
    "promotion",
    "company",
    "ownApp",
  ],
} as {
  enabled: boolean;
  productId: string;
  leadSource: string;
  priceEur: number;
  seats: number;
  endsAt: string;
  deliveryBy: string;
  videoYoutubeId: string | null;
  stripePriceId: { test: string | null; live: string | null };
  modules: readonly string[];
};

/** Both pre-sale prices, for the owner dashboard's "our own prices" filter. */
export function aiPresalePriceIds(): string[] {
  return Object.values(AI_PRESALE.stripePriceId).filter(
    (id): id is string => !!id
  );
}
