/**
 * "AI Toolkit for Woodworkers": the €19 offer on /ai/thanks. The product
 * itself (price, files) is the hidden `ai-toolkit` entry in
 * src/lib/shopProducts.ts.
 *
 * Every purchase gets its own single-use Stripe promotion code worth the
 * price of the toolkit, to take off the course when it opens. All those
 * codes hang off one Stripe coupon per mode: €19 off, once, limited to the
 * Stripe products with metadata course=ai, redeemable until `creditUntil`.
 * While a coupon id is null, purchases in that mode are delivered without
 * a code.
 *
 * The course product the coupon is limited to: prod_VlTHObbXlkcdw7 (live),
 * prod_VlSwklgEFpvjdY (test). The course price goes on that product.
 */
export const AI_TOOLKIT = {
  productId: "ai-toolkit",
  /** leads.source of a buyer who wasn't in `leads` before. */
  leadSource: "ai-toolkit",
  creditCoupon: {
    test: "W2gNtXm6",
    live: "u94vp1Mg",
  } as { test: string; live: string | null },
  /** Last day the credit code can be used (Europe/Bratislava). */
  creditUntil: "2027-03-31",
  /** "No thanks" on /ai/thanks goes here. */
  declineUrl: "https://www.instagram.com/tallwoodmaker.ai/",
} as const;

/** End of `creditUntil` in Bratislava (UTC+2 on that day), as a Date. */
export function toolkitCreditExpiry(): Date {
  return new Date(`${AI_TOOLKIT.creditUntil}T23:59:59+02:00`);
}
