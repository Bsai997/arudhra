import Link from "next/link";
import { AddToCartButton } from "@/components/product-actions";
import type { CatalogProduct, Variant } from "./all-mobiles";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
export function ProductCard({ product, variant, discounted = false, showStockAction = false }: {
  product: CatalogProduct;
  variant?: Variant;
  discounted?: boolean;
  showStockAction?: boolean;
}) {
  const imageUrl = variant?.image_url ?? "";
  const href = `/product/${product.slug}`;
  const mrp = variant?.mrp_price;
  const inStock = (variant?.stock_quantity ?? 0) > 0;

  return (
    <article className="catalog-card group flex min-w-0 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm transition-shadow hover:shadow-md focus-within:border-orange-300">
      <Link href={href} aria-label={product.product_name} className="block h-28 overflow-hidden rounded-xl bg-[#FDF1E9] p-2 sm:h-32">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" loading="lazy" />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full items-center justify-center rounded-xl bg-orange-50 text-xs font-medium text-orange-800">Image not added</span>
        )}
      </Link>
      <div className="flex grow flex-col pt-2">
        <h3 className="line-clamp-2 text-sm font-semibold leading-tight sm:text-base">
          <Link href={href} className="hover:underline">{product.product_name}</Link>
        </h3>
        {variant && <p className="mt-1 text-xs text-neutral-600">
          {variant.ram_gb} GB RAM · {variant.storage_gb} GB
        </p>}
        <div className="mt-auto pt-1">
          {variant && mrp != null && mrp > variant.price && <p className="text-xs text-neutral-600 line-through">{currency.format(mrp)}</p>}
          {variant && mrp != null && mrp > variant.price && (
            <span className="my-0.5 inline-flex h-[21px] w-[94px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#F26921] bg-white text-xs font-semibold text-[#F26921]">
              Arudra&apos;s price
            </span>)}
          <p className="text-lg font-bold leading-tight tracking-tight tabular-nums text-[black] sm:text-2xl">{variant ? currency.format(variant.price) : "Unavailable"}</p>
          {variant && mrp != null && mrp > variant.price && (
            <p className="text-xs font-semibold text-green-800">Save {currency.format(mrp - variant.price)}</p>
          )}
          {variant && (inStock || discounted || showStockAction) && <AddToCartButton
            disabled={!inStock}
            item={{
              variantId: variant.variant_id,
              productId: product.product_id,
              productName: product.product_name,
              brandName: product.brand_name,
              imageUrl,
              ramGb: variant.ram_gb,
              storageGb: variant.storage_gb,
              price: variant.price,
              mrpPrice: mrp ?? variant.price,
            }}
            className="mt-1.5 w-full"
          />}
          {(discounted || showStockAction) && <p className={inStock ? "mt-1 text-xs text-green-800" : "mt-1 text-xs text-neutral-600"}>
            {inStock ? "In stock" : "Out of stock"}
          </p>}
        </div>
      </div>
    </article>
  );
}

