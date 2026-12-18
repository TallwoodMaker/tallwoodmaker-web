import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import { bundleRegularPrice, type ShopProduct } from "@/lib/shopProducts";

/** Price of a product; a bundle also shows what its parts cost one by one. */
export function ProductPrice({ product }: { product: ShopProduct }) {
  const locale = useLocale();
  const t = useTranslations("productCard");
  const regular = bundleRegularPrice(product);

  return (
    <span className="text-[18px] font-extrabold">
      {formatPrice(locale, product.priceEur)}
      {regular !== null && regular > product.priceEur && (
        <>
          {" "}
          <s
            className="text-[15px] font-normal text-ink-muted"
            aria-label={t("regularPrice", {
              price: formatPrice(locale, regular),
            })}
          >
            {formatPrice(locale, regular)}
          </s>
        </>
      )}
    </span>
  );
}

/** Cover of a product in a 4:3 frame; a plain grey area without one. */
export function ProductCover({
  product,
  sizes,
}: {
  product: ShopProduct;
  sizes: string;
}) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-sand">
      {product.imageUrl && (
        <Image
          src={product.imageUrl}
          alt=""
          fill
          sizes={sizes}
          className="object-contain p-5"
        />
      )}
    </div>
  );
}

/**
 * Product on the homepage and the path pages: cover, type, name and price
 * (all from src/lib/shopProducts.ts). The whole tile links to the product.
 */
export function ProductTile({ product }: { product: ShopProduct }) {
  const t = useTranslations("productTypes");

  return (
    <Link
      href={`/shop/${product.id}`}
      className="group flex flex-col text-ink hover:text-ink"
    >
      <ProductCover
        product={product}
        sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 400px"
      />
      <span className="mt-4 label-mono text-ink-muted">{t(product.type)}</span>
      <span className="mt-1.5 font-display text-[22px] leading-[1.2] underline-offset-4 group-hover:underline">
        {product.title}
      </span>
      <span className="mt-auto pt-4">
        <span className="block border-t border-ink pt-3">
          <ProductPrice product={product} />
        </span>
      </span>
    </Link>
  );
}

/** Text card of the old path pages. Removed once those pages are rebuilt. */
export function PathProductCard({
  product,
  badge,
}: {
  product: ShopProduct;
  badge?: string;
  featured?: boolean;
}) {
  const t = useTranslations("products");

  return (
    <Link
      href={`/shop/${product.id}`}
      className="group flex flex-col gap-2.5 border border-border bg-white p-6 text-ink hover:text-ink"
    >
      {badge && (
        <span className="self-start bg-brand px-2.5 py-1 text-[12px] font-semibold text-ink">
          {badge}
        </span>
      )}
      <span className="font-display text-[22px] font-bold underline underline-offset-4 group-hover:decoration-2">
        {product.title}
      </span>
      <span className="text-[15px]">{t(`${product.id}.short`)}</span>
      <span className="mt-auto pt-2">
        <ProductPrice product={product} />
      </span>
    </Link>
  );
}
