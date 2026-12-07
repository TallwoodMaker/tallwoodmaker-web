import "server-only";
import { getTranslations } from "next-intl/server";

/**
 * The buyer's consent to immediate delivery, as stored with the order: the
 * moment the box was ticked and the sentence exactly as shown, in the
 * language of the page. Goes into the Stripe Checkout Session metadata, so
 * it stays attached to the order in Stripe. Call it only after checking
 * that withdrawalConsent=true was posted.
 */
export async function withdrawalConsentMetadata(
  locale: string
): Promise<{ withdrawal_consent_at: string; withdrawal_consent_text: string }> {
  const t = await getTranslations({ locale, namespace: "cart" });
  return {
    withdrawal_consent_at: new Date().toISOString(),
    // Stripe metadata values hold at most 500 characters.
    withdrawal_consent_text: t("withdrawal").slice(0, 500),
  };
}
