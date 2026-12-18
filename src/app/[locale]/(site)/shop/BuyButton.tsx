"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useCart } from "@/lib/cart/CartContext";

/**
 * "Buy" on a /shop card: puts the product in the cart and opens the cart,
 * where the existing checkout (with the immediate-delivery consent) starts.
 */
export default function BuyButton({
  productId,
  productTitle,
}: {
  productId: string;
  productTitle: string;
}) {
  const t = useTranslations("shop");
  const router = useRouter();
  const { add } = useCart();

  return (
    <button
      type="button"
      aria-label={t("buyAria", { product: productTitle })}
      onClick={() => {
        add(productId);
        router.push("/cart");
      }}
      className="btn btn-yellow"
    >
      {t("buy")}
    </button>
  );
}
