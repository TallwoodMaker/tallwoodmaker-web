"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  SHOP_AUDIENCES,
  type ShopAudience,
  type ShopProduct,
} from "@/lib/shopProducts";
import { ProductCover, ProductPrice } from "@/components/site/ProductCards";
import BuyButton from "./BuyButton";

type FilterValue = "all" | ShopAudience;

/**
 * Product grid of /shop with the audience filter. Filtering happens in the
 * browser, without a page load. A filter with no product on sale isn't
 * shown.
 */
export default function ShopGrid({ products }: { products: ShopProduct[] }) {
  const t = useTranslations("shop");
  const tt = useTranslations("productTypes");
  const tp = useTranslations("products");
  const [active, setActive] = useState<FilterValue>("all");

  const present = SHOP_AUDIENCES.filter((audience) =>
    products.some((p) => p.audience === audience),
  );
  const filters: FilterValue[] = ["all", ...present];
  const filtered =
    active === "all" ? products : products.filter((p) => p.audience === active);

  return (
    <>
      {present.length > 1 && (
        <div
          role="group"
          aria-label={t("filterLabel")}
          className="mb-10 flex flex-wrap gap-2.5"
        >
          {filters.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={active === value}
              onClick={() => setActive(value)}
              className={`min-h-11 cursor-pointer border-2 border-ink px-4 label-mono font-bold ${
                active === value
                  ? "bg-ink text-white"
                  : "bg-white text-ink hover:bg-brand"
              }`}
            >
              {value === "all" ? t("all") : t(`audience.${value}`)}
            </button>
          ))}
        </div>
      )}

      <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 nav:grid-cols-3">
        {filtered.map((product) => (
          <li key={product.id} className="flex flex-col">
            <Link
              href={`/shop/${product.id}`}
              className="group flex flex-col text-ink hover:text-ink"
            >
              <ProductCover
                product={product}
                sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 400px"
              />
              <span className="mt-4 label-mono text-ink-muted">
                {tt(product.type)} · {t(`audience.${product.audience}`)}
              </span>
              <span className="mt-1.5 font-display text-[22px] leading-[1.2] underline-offset-4 group-hover:underline">
                {product.title}
              </span>
            </Link>
            <p className="mt-2 text-[16px] leading-[1.5] text-ink-soft">
              {tp(`${product.id}.short`)}
            </p>
            <div className="mt-auto pt-5">
              <div className="flex items-center justify-between gap-4 border-t border-ink pt-4">
                <ProductPrice product={product} />
                <BuyButton
                  productId={product.id}
                  productTitle={product.title}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
