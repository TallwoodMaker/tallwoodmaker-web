import { SITE_URL } from "@/i18n/metadata";
import { stripe } from "@/lib/stripe";
import { getShopProduct, productFiles } from "@/lib/shopProducts";
import { createAdminClient } from "@/lib/supabase/admin";
import { sessionProductIds } from "@/lib/toolkitOrder";

/** How long the signed Supabase Storage link stays valid. */
const SIGNED_URL_TTL_SECONDS = 10 * 60;

/**
 * Download link used in order confirmation emails:
 * /api/order-file?s=<checkout session id>&p=<product id>&f=<file number>.
 *
 * The files sit in a private Storage bucket. The link in the email never
 * expires; each click checks with Stripe that the session is paid and
 * contains the product, then forwards to a freshly signed, short-lived
 * Storage link. Anything else goes to the homepage.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const sessionId = params.get("s") ?? "";
  const product = getShopProduct(params.get("p") ?? "");
  const file = product && productFiles(product)[Number(params.get("f") ?? "0")];
  const forward = (location: string) =>
    new Response(null, {
      status: 302,
      headers: { Location: location, "Cache-Control": "no-store" },
    });

  if (!product || !file || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) {
    return forward(SITE_URL);
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (
      session.payment_status !== "paid" ||
      !sessionProductIds(session).includes(product.id)
    ) {
      return forward(SITE_URL);
    }
  } catch {
    return forward(SITE_URL); // unknown session id
  }

  const { data, error } = await createAdminClient()
    .storage.from("shop-files")
    .createSignedUrl(file.storagePath, SIGNED_URL_TTL_SECONDS, {
      download: file.fileName,
    });
  if (error || !data?.signedUrl) {
    console.error("Order file signing failed:", error);
    return forward(SITE_URL);
  }
  return forward(data.signedUrl);
}
