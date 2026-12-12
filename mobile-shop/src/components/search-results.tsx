"use client";

import Link from "next/link";
import { AddToCartButton } from "./product-actions";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";
import type { Brand, Variant } from "@/components/all-mobiles";
import { CatalogFilters, readCatalogFilters } from "./catalog-filters";

const price = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const savings = (item: Variant) => Math.max(0, (item.mrp_price ?? item.price) - item.price);
const discount = (item: Variant) => item.mrp_price ? savings(item) / item.mrp_price : 0;
const normalize = (value: string) => value.toLowerCase().replace(/(\d)\s+(gb|tb)\b/g, "$1$2");
const capacity = (gb: number) => gb >= 1024 && gb % 1024 === 0 ? `${gb}GB ${gb / 1024}TB` : `${gb}GB`;

export function SearchSkeleton() {
  return <div role="status" aria-label="Loading search results" className="search-result-grid">
    {[0, 1, 2, 3].map((index) => <div key={index} className="h-48 rounded-2xl border border-stone-200 bg-stone-100 motion-safe:animate-pulse" />)}
  </div>;
}

export function SearchResults() {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadStorefrontCatalog().then((catalog) => {
      if (active) setBrands(catalog);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  const criteria = normalize(query).split(/\s+/).filter(Boolean);
  const { brand: brandId, ram, storage, minPrice, maxPrice, stock, sort } = readCatalogFilters(params);

  const rows = (brands ?? []).flatMap((brand) =>
    brand.products.filter((product) => product.is_active !== false).flatMap((product) => {
      if (brandId && String(brand.brand_id) !== brandId) return [];
      const label = normalize(`${brand.brand_name} ${product.product_name} ${product.slug.replaceAll("-", " ")}`);
      const matches = product.product_variants.filter((variant) => {
        const sizes = `${capacity(variant.ram_gb)} ${capacity(variant.storage_gb)}`.toLowerCase();
        const candidate = `${label} ${normalize(variant.color ?? "")} ${capacity(variant.ram_gb)} ram ${capacity(variant.storage_gb)} storage`.toLowerCase();
        const matchesQuery = criteria.every((term) => {
          if (/^\d+$/.test(term)) return new RegExp(`(?<![0-9])${term}(?![0-9])`).test(label);
          if (/^\d+(?:gb|tb)$/.test(term)) return sizes.split(" ").includes(term);
          return candidate.includes(term);
        });
        return variant.is_active !== false && matchesQuery
          && (!ram || String(variant.ram_gb) === ram) && (!storage || String(variant.storage_gb) === storage)
          && (!minPrice || variant.price >= minPrice) && (!maxPrice || variant.price <= maxPrice) && (!stock || (variant.stock_quantity ?? 0) > 0);
      });
      const score = criteria.filter((term) => label.includes(term)).length;
      return matches.map((variant) => ({ product, brand, variant, score }));
    })
  );
  rows.sort((a, b) => {
    if (sort === "low") return a.variant.price - b.variant.price;
    if (sort === "high") return b.variant.price - a.variant.price;
    if (sort === "discount") return discount(b.variant) - discount(a.variant);
    return b.score - a.score || Number((b.variant.stock_quantity ?? 0) > 0) - Number((a.variant.stock_quantity ?? 0) > 0)
      || a.variant.price - b.variant.price;
  });

  const variants = (brands ?? []).flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .flatMap((product) => product.product_variants.filter((item) => item.is_active !== false)));
  const options = (key: "ram_gb" | "storage_gb") => [...new Set(variants.map((item) => item[key]))].sort((a, b) => a - b);
  const productCount = new Set(rows.map(({ product }) => product.product_id)).size;

  const heading = <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{query ? `Search results for “${query}”` : "Search mobiles"}</h1>;

  return (
    <>
      {(!query || !brands || failed) && <div className="mb-2">{heading}</div>}
      {!query ? <p className="rounded-xl bg-white p-4 text-stone-600">Enter a brand, phone model, colour, or storage size to start.</p>
        : failed ? <p role="alert" className="rounded-xl bg-white p-4 text-red-800">Unable to load the catalog. Refresh to try again.</p>
        : !brands ? <SearchSkeleton /> : (
          <>
            <CatalogFilters
              heading={heading}
              count={<>{productCount} {productCount === 1 ? "matching model" : "matching models"} · {rows.length} {rows.length === 1 ? "configuration" : "configurations"}</>}
              brands={brands}
              ramOptions={options("ram_gb")}
              storageOptions={options("storage_gb")}
              relevance
            />
            {rows.length === 0 ? <div className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-bold">No matching mobiles</h2><p className="mt-1 text-sm text-stone-600">Try a different search or clear your filters.</p></div> : (
              <div className="search-result-grid">
                {rows.map(({ product, brand, variant }, index) => (
                  <article key={variant.variant_id} className="search-result-card product-card" style={{ animationDelay: `${Math.min(index, 3) * 55}ms` }}>
                    <div className="product-card-image h-28 sm:h-32">
                      {variant.image_url ? (
                        // Catalog image hosts and paths come from Supabase.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={variant.image_url} loading="lazy" alt={[product.product_name, variant.color].filter(Boolean).join(" · ")} />
                      ) : <span className="p-2 text-center text-xs text-stone-600">Image unavailable</span>}
                    </div>
                    <div className="product-card-info items-start gap-1">
                      <p className="text-xs font-semibold text-orange-900">{brand.brand_name}</p>
                      <h2 className="break-words text-base font-bold leading-tight sm:text-lg">{product.product_name}</h2>
                      <p className="product-card-spec text-xs">{variant.color ? `${variant.color} · ` : ""}{variant.ram_gb} GB RAM · {variant.storage_gb} GB storage</p>
                      <div className="product-card-mrp-slot mt-auto text-xs">{savings(variant) > 0 && <s className="product-card-mrp">MRP {price.format(variant.mrp_price!)}</s>}</div>
                      <p className="product-card-label">Arudra&apos;s price</p>
                      <p className="product-card-price text-xl font-bold tabular-nums">{price.format(variant.price)}</p>
                      <div className="product-card-savings-slot text-xs">{savings(variant) > 0 && <span className="product-card-positive font-semibold">Save {price.format(savings(variant))}</span>}</div>
                      <div className="mt-auto flex w-full flex-wrap gap-2">
                        <Link href={`/product/${product.slug}`} className="inline-flex min-h-11 items-center rounded-lg bg-[#F26921] px-3 py-2 text-sm font-semibold text-white hover:bg-[#8e2e09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800">Buy in Arudra</Link>
                        <AddToCartButton disabled={(variant.stock_quantity ?? 0) <= 0} item={{
                          variantId: variant.variant_id,
                          productId: product.product_id,
                          productName: product.product_name,
                          brandName: brand.brand_name,
                          imageUrl: variant.image_url ?? "",
                          ramGb: variant.ram_gb,
                          storageGb: variant.storage_gb,
                          price: variant.price,
                          mrpPrice: variant.mrp_price ?? variant.price,
                        }} className="w-fit" />
                      </div>
                      {(variant.stock_quantity ?? 0) > 0 ? <p className="product-card-positive text-xs">In stock</p> : <p className="product-card-spec text-xs">Out of stock</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
    </>
  );
}
