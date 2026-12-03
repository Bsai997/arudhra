"use client";

import Image from "next/image";
import Link from "next/link";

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

function ProductCard({ product, variant, featured = false }: {
  product: CatalogProduct;
  variant?: Variant;
  featured?: boolean;
}) {
  const imageUrl = variant?.image_url || "/phone-placeholder.svg";
  const href = `/product/${product.slug}`;
  const mrp = variant?.mrp_price;
  const inStock = (variant?.stock_quantity ?? 0) > 0;

  return (
    <article className={featured
      ? "flex min-w-0 flex-1 flex-row-reverse items-center gap-2 p-2 sm:gap-3 sm:p-3"
      : "flex w-40 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 p-2 shadow-sm sm:w-[29%] sm:min-w-40"}>
      <Link href={href} aria-label={product.product_name} className={featured
        ? "block h-28 w-[44%] shrink-0 sm:h-full sm:max-h-52"
        : "block h-28 rounded-xl bg-[#FDF1E9] p-2 sm:h-36 lg:h-40"}>
        {/* Catalog image hosts are supplied dynamically by Supabase. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="" className="h-full w-full object-contain" loading={featured ? "eager" : "lazy"} />
      </Link>
      <div className={featured ? "min-w-0 flex-1" : "flex grow flex-col pt-2"}>
        <h3 className="text-sm font-semibold leading-tight sm:text-base">
          <Link href={href} className="hover:underline">{product.product_name}</Link>
        </h3>
        {variant && <p className="mt-1 text-xs text-neutral-600">
          {featured && variant.color && `${variant.color} · `}{variant.ram_gb} GB RAM · {variant.storage_gb} GB
        </p>}
        <div className="mt-auto pt-1">
          {variant && mrp != null && mrp > variant.price && <p className="text-xs text-neutral-600 line-through">{currency.format(mrp)}</p>}
          {variant && (featured || (mrp != null && mrp > variant.price)) && (
            <span className="my-0.5 inline-block rounded bg-[#FF681F] px-1.5 text-xs font-semibold text-[#201109]">Arudhra&apos;s Price</span>
          )}
          <p className="text-lg font-bold leading-tight text-[#008C23] sm:text-2xl">{variant ? currency.format(variant.price) : "Unavailable"}</p>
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
            className={`mt-1 min-h-8 rounded-full bg-[#C3440A] px-3 text-sm font-semibold text-white hover:bg-[#AA3807] ${featured ? "w-fit" : "w-full"}`}
          />}
          {variant && !inStock && <p className="mt-2 text-sm text-neutral-600">Out of stock</p>}
        </div>
      </div>
    </article>
  );
}

export function AllMobiles({ brands, loading, selectedBrand, onShowAll }: {
  brands: Brand[];
  loading: boolean;
  selectedBrand: Brand | null;
  onShowAll: () => void;
}) {
  const products = brands.flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .map((product) => ({ ...product, brand_name: brand.brand_name, variant: selectVariant({ ...product, brand_name: brand.brand_name }) })));
  const featured = products.find((product) => /iphone 18 pro/i.test(product.product_name) && (product.variant?.stock_quantity ?? 0) > 0)
    ?? products.find((product) => (product.variant?.stock_quantity ?? 0) > 0);
  const visible = selectedBrand ? products.filter((product) => product.brand_name === selectedBrand.brand_name) : products;

  return (
    <>
      <section id="deals" aria-label="Mega offers" className="grid grid-cols-[min(26%,15rem)_minmax(0,1fr)] gap-2 sm:gap-3">
        <Image src="/promotions/accessories-bundle.png" alt="Arudra Mega Offers" width={654} height={644} sizes="25vw" className="h-auto w-full self-center" />
        <div className="flex min-h-32 flex-col overflow-hidden rounded-xl border-2 border-[#FFDD00] bg-orange-50/30 sm:flex-row">
          {featured ? <ProductCard product={featured} variant={featured.variant} featured /> : <p className="m-auto p-3 text-sm">{loading ? "Loading featured offer…" : "Featured offers are currently unavailable."}</p>}
          <div role="group" aria-label="Featured accessories" className="flex items-center justify-center gap-3 bg-[#FF681F] px-2 py-1 sm:w-[30%] sm:shrink-0 sm:flex-col sm:gap-0 sm:rounded-l-[24%] sm:px-4">
            <Image src="/promotions/meta-glasses.png" alt="Meta Glasses" width={388} height={134} sizes="(max-width: 639px) 72px, 140px" className="h-auto w-[32%] max-w-36 sm:w-[80%]" />
            <Image src="/promotions/speaker.png" alt="Portable speaker" width={415} height={415} sizes="(max-width: 639px) 80px, 170px" className="-my-4 h-auto w-[37%] max-w-44 sm:w-full" />
            <Image src="/promotions/adapter.png" alt="Wall charger" width={224} height={224} sizes="(max-width: 639px) 42px, 80px" className="h-auto w-[19%] max-w-20 sm:w-[52%]" />
          </div>
        </div>
      </section>
      <section id="brand-mobiles" aria-label={selectedBrand ? `${selectedBrand.brand_name} Mobiles` : "All Mobiles"} className="mt-4 grid min-w-0 grid-cols-[minmax(76px,min(22%,11rem))_minmax(0,1fr)] gap-2 sm:mt-5 sm:gap-4">
        <a href="#deals" aria-label="Shop top offers" className="self-start rounded-xl">
          <Image src="/promotions/top-discounts.png" alt="" width={560} height={960} sizes="22vw" className="h-auto w-full" />
        </a>
        <div className="min-w-0">
          {selectedBrand && <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">{selectedBrand.brand_name} Mobiles</h2>
            <button type="button" onClick={onShowAll} className="text-sm text-orange-800 underline">Show all</button>
          </div>}
          {visible.length > 0 ? <div role="region" tabIndex={0} aria-label="Scrollable product cards" className="flex snap-x gap-2 overflow-x-auto px-0.5 pt-0.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3">
            {visible.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
          </div> : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading mobiles…" : "No mobiles available."}</p>}
        </div>
      </section>
    </>
  );
}
