"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import "./all-mobiles.css";
import { CatalogFilters, readCatalogFilters } from "./catalog-filters";

import { AddToCartButton } from "@/components/product-actions";

export type Variant = {
  variant_id: number;
  ram_gb: number;
  storage_gb: number;
  color?: string | null;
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

export type CatalogProduct = Product & { brand_name: string };

export type Brand = {
  brand_id: number;
  brand_name: string;
  logo_url: string | null;
  products: Product[];
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
function selectVariant(product: CatalogProduct) {
  const active = product.product_variants
    .filter((variant) => variant.is_active !== false)
    .sort((first, second) => first.price - second.price);
  return active.find((variant) => (variant.stock_quantity ?? 0) > 0) ?? active[0];
}

function ProductCard({ product, variant }: {
  product: CatalogProduct;
  variant?: Variant;
}) {
  const imageUrl = variant?.image_url ?? "";
  const href = `/product/${product.slug}`;
  const mrp = variant?.mrp_price;
  const inStock = (variant?.stock_quantity ?? 0) > 0;

  return (
    <article data-reveal="pending" data-reveal-stagger="product" className="catalog-card group flex min-w-0 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm transition-shadow hover:shadow-md focus-within:border-orange-300">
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
          {variant && inStock && <AddToCartButton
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
        </div>
      </div>
    </article>
  );
}

export function AllMobiles({ brands, loading, selectedBrand }: {
  brands: Brand[];
  loading: boolean;
  selectedBrand: Brand | null;
}) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const { brand: brandId, ram, storage, minPrice, maxPrice, stock: inStock, sort } = readCatalogFilters(params);
  const matchesVariant = (variant: Variant) =>
    variant.is_active !== false &&
    (!ram || variant.ram_gb === Number(ram)) &&
    (!storage || variant.storage_gb === Number(storage)) &&
    (!minPrice || variant.price >= minPrice) &&
    (!maxPrice || variant.price <= maxPrice) &&
    (!inStock || (variant.stock_quantity ?? 0) > 0);
  const discount = (variant?: Variant) =>
    variant?.mrp_price && variant.mrp_price > variant.price
      ? (variant.mrp_price - variant.price) / variant.mrp_price : 0;
  const products = brands.flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .map((product) => ({ ...product, brand_name: brand.brand_name, brandId: brand.brand_id, variant: selectVariant({ ...product, brand_name: brand.brand_name }) })));
  const discounted = products.flatMap((product) => {
    const variant = product.product_variants
      .filter((item) => item.is_active !== false && discount(item) > 0)
      .sort((a, b) => discount(b) - discount(a))[0];

    return variant ? [{ ...product, variant }] : [];
  }).sort((a, b) => discount(b.variant) - discount(a.variant));
  const needsVariant = Boolean(ram || storage || minPrice || maxPrice || inStock || sort === "discount");
  const visible = products
    .filter((product) => (!selectedBrand || product.brandId === selectedBrand.brand_id)
      && (!brandId || product.brandId === Number(brandId))
      && query.toLowerCase().split(/\s+/).every((word) => `${product.brand_name} ${product.product_name}`.toLowerCase().includes(word)))
    .flatMap((product) => {
      if (!needsVariant) return [product];
      const variants = product.product_variants.filter(matchesVariant);
      if (!variants.length) return [];
      const variant = sort === "discount"
        ? variants.sort((a, b) => discount(b) - discount(a))[0]
        : selectVariant({ ...product, product_variants: variants });
      return [{ ...product, variant }];
    });
  if (sort === "low") visible.sort((a, b) => (a.variant?.price ?? Infinity) - (b.variant?.price ?? Infinity));
  if (sort === "high") visible.sort((a, b) => (b.variant?.price ?? -Infinity) - (a.variant?.price ?? -Infinity));
  if (sort === "discount") visible.sort((a, b) => discount(b.variant) - discount(a.variant));

  const variants = products.flatMap((product) => product.product_variants.filter((variant) => variant.is_active !== false));
  const ramOptions = [...new Set(variants.map((variant) => variant.ram_gb))].sort((a, b) => a - b);
  const storageOptions = [...new Set(variants.map((variant) => variant.storage_gb))].sort((a, b) => a - b);
  return (
    <>
      <section id="top-discounts" className="mt-6 min-w-0">
        <h2 data-reveal="pending" className="mb-3 text-xl font-bold tracking-tight">ARUDRA Top Discounts</h2>
        <div role="region" tabIndex={0} aria-label="Discounted mobiles" className="catalog-scroll catalog-discounts">
          <div data-reveal="pending" data-reveal-delay="section" className="relative min-h-40 w-[var(--catalog-card-width)] shrink-0 snap-start overflow-hidden rounded-xl">
            <Image src="/promotions/top.png" alt="Arudra’s Top Discounts" fill sizes="(max-width: 640px) 165px, 230px" className="object-fill" />
          </div>
          {discounted.length > 0 ? (
            discounted.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)
          ) : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading offers…" : "No discounted mobiles right now."}</p>}
        </div>
      </section>
      <section className="mt-6 min-w-0" aria-labelledby="prize-wheel-title">
        {/* <h2 id="prize-wheel-title" className="mb-3 text-xl font-bold tracking-tight">Prize Wheel</h2> */}
        <div className="mx-auto w-full max-w-[360px]">
          <div className="relative z-10 -translate-y-[2%]">
            <Image src="/promotions/prize-wheel.png" alt="Arudra prize wheel" width={768} height={768} sizes="(max-width: 392px) 100vw, 360px" className="h-auto w-full" />
            <Image src="/promotions/wheel-pointer.png" alt="" width={768} height={768} sizes="60px" className="absolute bottom-[-2%] left-1/2 w-[15%] -translate-x-1/2" />
          </div>
          <Image src="/promotions/wheel-stand.png" alt="" width={2172} height={724} sizes="280px" className="relative mx-auto -mt-[7%] h-auto w-4/5" />
        </div>
      </section>
      <section id="brand-mobiles" className="mt-6 min-w-0">
        <CatalogFilters
          heading={<div>
            <h2 data-reveal="pending" className="text-xl font-bold tracking-tight">All Mobiles</h2>
            {(query || selectedBrand) && <p className="mt-1 text-sm text-stone-600">{query ? "Results for “" + query + "”" : selectedBrand?.brand_name}</p>}
          </div>}
          brands={brands}
          ramOptions={ramOptions}
          storageOptions={storageOptions}
        />
        {visible.length > 0 ? (
          <div className="catalog-frame">
          {[0, 1].map((rowIndex) => (
            <div key={rowIndex} role="region" tabIndex={0} aria-label={`Mobiles row ${rowIndex + 1}`} className="catalog-scroll catalog-discounts">
              {visible.filter((_, index) => index % 2 === rowIndex).map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
            </div>
          ))}
          </div>
        ) : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading mobiles…" : "No mobiles match. Try clearing your filters."}</p>}
      </section>
    </>
  );
}
