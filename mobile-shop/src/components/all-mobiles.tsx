"use client";

import Link from "next/link";
import { AddToCartButton } from "@/components/product-actions";

export type Variant = {
  variant_id: number;
  ram_gb: number;
  storage_gb: number;
  price: number;
  mrp_price?: number | null;
  image_url?: string | null;
  stock_quantity?: number;
  is_active: boolean | null;
};

export type Product = {
  product_id: number;
  product_name: string;
  slug: string;
  is_active: boolean | null;
  product_variants: Variant[];
};

export type CatalogProduct = Product & {
  brand_name: string;
};

export type Brand = {
  brand_id: number;
  brand_name: string;
  logo_url: string | null;
  products: Product[];
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

type AllMobilesProps = {
  brands: Brand[];
  loading: boolean;
  selectedBrand: Brand | null;
  onShowAll: () => void;
};

export function AllMobiles({
  brands,
  loading,
  selectedBrand,
  onShowAll,
}: AllMobilesProps) {
  const visibleProducts: CatalogProduct[] = selectedBrand
    ? selectedBrand.products.map((product) => ({
        ...product,
        brand_name: selectedBrand.brand_name,
      }))
    : brands.flatMap((brand) =>
        brand.products.map((product) => ({
          ...product,
          brand_name: brand.brand_name,
        })),
      );

  const activeProducts = visibleProducts.filter(
    (product) => product.is_active !== false,
  );

  return (
    <section id="brand-mobiles" className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-black">
          {selectedBrand ? `${selectedBrand.brand_name} Mobiles` : "All Mobiles"}
        </h2>
        {selectedBrand && (
          <button
            type="button"
            onClick={onShowAll}
            className="text-sm font-bold text-orange-600"
          >
            Show all
          </button>
        )}
      </div>

      {loading ? (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500">
          Loading mobiles...
        </p>
      ) : activeProducts.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500">
          No mobiles available for this brand.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3">
          {activeProducts.map((product) => {
            const activeVariants = product.product_variants.filter(
              (variant) => variant.is_active !== false,
            );
            const lowestPrice =
              activeVariants.length > 0
                ? Math.min(...activeVariants.map((variant) => variant.price))
                : null;
            const variant = activeVariants[0];
            const mrpPrice =
              variant?.mrp_price && variant.mrp_price > (variant.price ?? 0)
                ? variant.mrp_price
                : null;
            const discount =
              mrpPrice && variant
                ? Math.round(((mrpPrice - variant.price) / mrpPrice) * 100)
                : null;

            return (
              <article
                key={product.product_id}
                className="max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-orange-400 hover:shadow-md sm:rounded-2xl"
              >
                <Link href={`/product/${product.slug}`} className="block">
                <div className="relative flex h-40 items-center justify-center bg-slate-50 px-2 sm:h-64 sm:px-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={variant?.image_url || "/phone-placeholder.svg"}
                    alt={product.product_name}
                    className="h-full w-full object-contain"
                  />
                </div>
                </Link>

                <div className="p-2 sm:p-4">
                  {variant && (
                    <p className="text-[11px] text-slate-600 sm:text-sm">
                      {variant.storage_gb} GB + {variant.ram_gb} GB
                    </p>
                  )}
                  <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-tight sm:text-2xl">
                    {/* {product.brand_name} {product.product_name} */}
                    {product.product_name}
                  </h3>

                  {mrpPrice && (
                    <p className="mt-2 text-xs text-slate-500 line-through sm:text-lg">
                      {formatPrice(mrpPrice)}
                    </p>
                  )}
                  {discount && (
                    <span className="mt-2 inline-block rounded-full border border-orange-400 px-3 py-1 text-xs text-orange-600">
                      Arudhra&apos;s price
                    </span>
                  )}
                  <p className="mt-1 text-xl font-black sm:text-4xl">
                    {lowestPrice === null
                      ? "Unavailable"
                      : formatPrice(lowestPrice)}
                  </p>
                  {discount && (
                    <p className="mt-1 text-sm font-bold text-green-700">
                      {discount}% off
                    </p>
                  )}

                 {variant && (
  <AddToCartButton
    item={{
      variantId: variant.variant_id,
      productId: product.product_id,
      productName: product.product_name,
      brandName: product.brand_name,
      imageUrl: variant.image_url ?? "/phone-placeholder.svg",
      ramGb: variant.ram_gb,
      storageGb: variant.storage_gb,
      price: variant.price,
      mrpPrice: variant.mrp_price ?? variant.price,
    }}
    disabled={(variant.stock_quantity ?? 0) <= 0}
    className="mt-3 w-full rounded-full bg-[#F26921] py-2 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-50 sm:mt-4 sm:py-3 sm:text-lg"
  />
)}

                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
