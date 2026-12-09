"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

function ProductCard({ product, variant, featured = false }: {
  product: CatalogProduct;
  variant?: Variant;
  featured?: boolean;
}) {
  const imageUrl = variant?.image_url ?? "";
  const href = `/product/${product.slug}`;
  const mrp = variant?.mrp_price;
  const inStock = (variant?.stock_quantity ?? 0) > 0;

  return (
    <article data-reveal="pending" data-reveal-delay={featured ? "section" : undefined} data-reveal-stagger={featured ? undefined : "product"} className={featured
      ? "flex min-w-0 flex-1 flex-row-reverse items-center gap-2 p-2.5 sm:gap-4 sm:p-4"
      : "catalog-card group flex min-w-0 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm transition-shadow hover:shadow-md focus-within:border-orange-300"}>
      <Link href={href} aria-label={product.product_name} className={featured
        ? "block h-28 w-[42%] shrink-0 sm:h-40 lg:h-48"
        : "block h-28 overflow-hidden rounded-xl bg-[#FDF1E9] p-2 sm:h-32"}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" loading={featured ? "eager" : "lazy"} />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full items-center justify-center rounded-xl bg-orange-50 text-xs font-medium text-orange-800">Image not added</span>
        )}
      </Link>
      <div className={featured ? "min-w-0 flex-1" : "flex grow flex-col pt-2"}>
        <h3 className="line-clamp-2 text-sm font-semibold leading-tight sm:text-base">
          <Link href={href} className="hover:underline">{product.product_name}</Link>
        </h3>
        {variant && <p className="mt-1 text-xs text-neutral-600">
          {featured && variant.color && `${variant.color} · `}{variant.ram_gb} GB RAM · {variant.storage_gb} GB
        </p>}
        <div className="mt-auto pt-1">
          {variant && mrp != null && mrp > variant.price && <p className="text-xs text-neutral-600 line-through">{currency.format(mrp)}</p>}
          {variant && (featured || (mrp != null && mrp > variant.price)) && (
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
            className={`mt-1.5 min-h-10 rounded-full bg-[#B83C08] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#9F3308] active:bg-[#8F2A06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${featured ? "w-fit" : "w-full"}`}
          />}
          {variant && <p className={inStock ? "mt-2 text-xs text-green-800" : "mt-2 text-sm text-neutral-600"}>{inStock ? "In stock" : "Out of stock"}</p>}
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
  const catalogRef = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState({ previous: false, next: false });

  function scrollCatalog(direction: number) {
    const catalog = catalogRef.current;
    if (!catalog) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    catalog.scrollBy({ left: direction * catalog.clientWidth * 0.85, behavior: reducedMotion ? "auto" : "smooth" });
  }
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
  const featured = products.find((product) => /iphone 18 pro/i.test(product.product_name) && (product.variant?.stock_quantity ?? 0) > 0)
    ?? products.find((product) => (product.variant?.stock_quantity ?? 0) > 0);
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
  const visibleCount = visible.length;
  useEffect(() => {
    const catalog = catalogRef.current;
    if (!catalog) return;

    function updateEdges() {
      if (!catalog) return;
      const previous = catalog.scrollLeft > 2;
      const next = catalog.scrollLeft + catalog.clientWidth < catalog.scrollWidth - 2;
      setScrollEdges((current) => current.previous === previous && current.next === next ? current : { previous, next });
    }

    const observer = new ResizeObserver(updateEdges);
    observer.observe(catalog);
    catalog.addEventListener("scroll", updateEdges, { passive: true });
    updateEdges();
    return () => {
      observer.disconnect();
      catalog.removeEventListener("scroll", updateEdges);
    };
  }, [visibleCount]);

  if (sort === "low") visible.sort((a, b) => (a.variant?.price ?? Infinity) - (b.variant?.price ?? Infinity));
  if (sort === "high") visible.sort((a, b) => (b.variant?.price ?? -Infinity) - (a.variant?.price ?? -Infinity));
  if (sort === "discount") visible.sort((a, b) => discount(b.variant) - discount(a.variant));

  const variants = products.flatMap((product) => product.product_variants.filter((variant) => variant.is_active !== false));
  const ramOptions = [...new Set(variants.map((variant) => variant.ram_gb))].sort((a, b) => a - b);
  const storageOptions = [...new Set(variants.map((variant) => variant.storage_gb))].sort((a, b) => a - b);
  return (
    <>
      <section id="deals">
        <h2 data-reveal="pending" className="mb-3 text-xl font-bold tracking-tight">Top Offers</h2>
        <div className="grid grid-cols-[min(26%,15rem)_minmax(0,1fr)] gap-2 sm:gap-3">
        <Image data-reveal="pending" src="/promotions/accessories-bundle.png" alt="Arudra Mega Offers" width={654} height={644} sizes="25vw" className="h-auto w-full self-center" />
        <div className="flex min-h-32 flex-col overflow-hidden rounded-2xl border-2 border-[#FFDD00] bg-orange-50/30 sm:flex-row">
          {featured ? <ProductCard product={featured} variant={featured.variant} featured /> : <p className="m-auto p-3 text-sm">{loading ? "Loading featured offer…" : "Featured offers are currently unavailable."}</p>}
          <div role="group" aria-label="Featured accessories" data-reveal="pending" data-reveal-delay="section" className="flex items-center justify-center gap-3 bg-[#FF681F] px-2 py-2 sm:w-[30%] sm:shrink-0 sm:flex-col sm:gap-0 sm:rounded-l-[24%] sm:px-4">
            <Image src="/promotions/meta-glasses.png" alt="Meta Glasses" width={388} height={134} sizes="(max-width: 639px) 72px, 140px" className="h-auto w-[32%] max-w-36 sm:w-[80%]" />
            <Image src="/promotions/speaker.png" alt="Portable speaker" width={415} height={415} sizes="(max-width: 639px) 80px, 170px" className="-my-4 h-auto w-[37%] max-w-44 sm:w-full" />
            <Image src="/promotions/adapter.png" alt="Wall charger" width={224} height={224} sizes="(max-width: 639px) 42px, 80px" className="h-auto w-[19%] max-w-20 sm:w-[52%]" />
          </div>
        </div>
        </div>
      </section>

      <section id="top-discounts" className="mt-6 min-w-0">
        <h2 data-reveal="pending" className="mb-3 text-xl font-bold tracking-tight">Top Discounts</h2>
        <div className="grid min-w-0 grid-cols-[minmax(70px,18%)_minmax(0,1fr)] gap-3">
          <Image data-reveal="pending" data-reveal-delay="section" src="/promotions/top-discounts.png" alt="Arudra’s Top Discounts" width={560} height={960} sizes="18vw" className="h-auto w-full max-w-40 self-start rounded-xl" />
          {discounted.length > 0 ? (
            <div role="region" tabIndex={0} aria-label="Discounted mobiles" className="catalog-scroll catalog-discounts">
              {discounted.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
            </div>
          ) : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading offers…" : "No discounted mobiles right now."}</p>}
        </div>
      </section>

      <section id="brand-mobiles" className="mt-6 min-w-0">
        <CatalogFilters
          heading={<div>
            <h2 data-reveal="pending" className="text-xl font-bold tracking-tight">All Mobiles</h2>
            {(query || selectedBrand) && <p className="mt-1 text-sm text-stone-600">{query ? "Results for “" + query + "”" : selectedBrand?.brand_name}</p>}
          </div>}
          count={!loading && <>{visibleCount} matching {visibleCount === 1 ? "mobile" : "mobiles"}</>}
          brands={brands}
          ramOptions={ramOptions}
          storageOptions={storageOptions}
        />
        {visible.length > 0 ? (
          <div className="catalog-frame">
          <div ref={catalogRef} role="region" tabIndex={0} aria-label="Scrollable product cards" className="catalog-scroll catalog-two-rows">
            {visible.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
          </div>
          <button type="button" className="catalog-arrow catalog-arrow-prev" aria-label="Previous mobiles" disabled={!scrollEdges.previous} onClick={() => scrollCatalog(-1)}>‹</button>
          <button type="button" className="catalog-arrow catalog-arrow-next" aria-label="Next mobiles" disabled={!scrollEdges.next} onClick={() => scrollCatalog(1)}>›</button>
          </div>
        ) : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading mobiles…" : "No mobiles match. Try clearing your filters."}</p>}
      </section>
    </>
  );
}
