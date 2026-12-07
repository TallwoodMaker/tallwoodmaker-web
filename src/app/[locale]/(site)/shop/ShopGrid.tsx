"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  bundleRegularPrice,
  bundleSaving,
  productInside,
  type ShopProduct,
  type ShopProductCategory,
} from "@/lib/shopProducts";
import { formatPrice } from "@/lib/format";
import ProductThumbnail from "./ProductThumbnail";
import AddToCartButton from "./AddToCartButton";

type FilterValue = "all" | ShopProductCategory;

export default function ShopGrid({
  products,
  categories,
}: {
  products: ShopProduct[];
  categories: ShopProductCategory[];
}) {
  const t = useTranslations("shop");
  const tc = useTranslations("productCard");
  const tp = useTranslations("products");
  const locale = useLocale();
  const [activeCategory, setActiveCategory] = useState<FilterValue>("all");

  const presentCategoryIds = new Set(products.map((p) => p.category));
  const presentCategories = categories.filter((c) => presentCategoryIds.has(c));

  const filtered =
    activeCategory === "all"
      ? products
      : products.filter((p) => p.category === activeCategory);

  const filters: FilterValue[] = ["all", ...presentCategories];

  return (
    <>
      {presentCategories.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {filters.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={activeCategory === value}
              onClick={() => setActiveCategory(value)}
              className={`min-h-11 cursor-pointer rounded-full px-4 text-[14px] font-semibold ${
                activeCategory === value
                  ? "bg-ink text-brand"
                  : "border border-border text-ink hover:border-ink"
              }`}
            >
              {value === "all" ? t("all") : t(`categories.${value}`)}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((product) => {
          const regular = bundleRegularPrice(product);
          const saving = bundleSaving(product);
          const inside = productInside(product);
          // Only the lines that are filled in (src/lib/shopProducts.ts).
          const insideLines = [
            inside.pages !== null && tc("pages", { count: inside.pages }),
            inside.drawings !== null &&
              tc("drawings", { count: inside.drawings }),
            inside.cutLists !== null &&
              tc("cutLists", { count: inside.cutLists }),
          ].filter((line): line is string => !!line);

          return (
            <div
              key={product.id}
              className="mx-auto flex w-full max-w-[280px] flex-col gap-2"
            >
              <Link href={`/shop/${product.id}`} className="group block">
                <div className="relative mb-2 aspect-[2/3] overflow-hidden rounded-[10px]">
                  <ProductThumbnail product={product} sizes="280px" />
                  {saving !== null && (
                    <span className="absolute left-2.5 top-2.5 rounded-md bg-brand px-2.5 py-1 text-[13px] font-semibold text-ink">
                      {tc("save", { amount: saving })}
                    </span>
                  )}
                </div>
                <div className="text-[16px] font-semibold leading-snug text-ink group-hover:underline">
                  {product.title}
                </div>
              </Link>
              <p className="text-[14px] leading-[1.45] text-ink-soft">
                {tp(`${product.id}.short`)}
              </p>
              {insideLines.length > 0 && (
                <div className="text-[13px] leading-[1.45] text-ink-soft">
                  <div className="font-semibold text-ink">{tc("inside")}</div>
                  <ul>
                    {insideLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="font-mono text-[12px] text-ink-muted">
                {tc("format")}
              </div>
              <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1 text-[15px] font-semibold text-ink">
                <span>{formatPrice(locale, product.priceEur)}</span>
                {saving !== null && regular !== null && (
                  <s
                    className="font-normal text-ink-muted"
                    aria-label={tc("regularPrice", {
                      price: formatPrice(locale, regular),
                    })}
                  >
                    {formatPrice(locale, regular)}
                  </s>
                )}
              </div>
              <AddToCartButton productId={product.id} compact />
            </div>
          );
        })}
      </div>
    </>
  );
}
