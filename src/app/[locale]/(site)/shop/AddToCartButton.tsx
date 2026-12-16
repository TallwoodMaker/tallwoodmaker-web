"use client";

import { useTranslations } from "next-intl";
import { useCart } from "@/lib/cart/CartContext";

export default function AddToCartButton({
  productId,
  compact = false,
}: {
  productId: string;
  compact?: boolean;
}) {
  const t = useTranslations("shop");
  const { isInCart, toggle } = useCart();
  const inCart = isInCart(productId);

  return (
    <button
      type="button"
      onClick={() => toggle(productId)}
      className={`min-h-11 w-full cursor-pointer font-bold ${
        compact ? "px-3 py-2 text-[13px]" : "px-7 py-3.5 text-[15px]"
      } ${
        // Yellow = "click here"; once the product is in the cart the button
        // (now "remove") is only outlined.
        inCart
          ? "border border-ink bg-white text-ink hover:bg-ink hover:text-cream"
          : "bg-brand text-ink hover:bg-ink hover:text-cream"
      }`}
    >
      {inCart ? t("inCartRemove") : t("addToCart")}
    </button>
  );
}
