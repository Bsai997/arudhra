"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { Brand, CatalogProduct, Variant } from "../home/all-mobiles";
import { ProductCard } from "../product/product-card";
import { CatalogFilters, copyCatalogParams, readCatalogFilters } from "./catalog-filters";
import { SeeMoreLink } from "../shared/see-more-link";
import { discountRate } from "@/lib/discounted-catalog";
import "../home/all-mobiles.css";

function selectVariant(product: CatalogProduct) {
  const active = product.product_variants
    .filter((variant) => variant.is_active !== false)
    .sort((first, second) => first.price - second.price);
  return active.find((variant) => (variant.stock_quantity ?? 0) > 0) ?? active[0];
}

export function useMobileProducts(brands: Brand[]) {
  return useMemo(() => brands.flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .map((product) => ({ ...product, brand_name: brand.brand_name, brandId: brand.brand_id, variant: selectVariant({ ...product, brand_name: brand.brand_name }) }))), [brands]);
}

type MobileProduct = ReturnType<typeof useMobileProducts>[number];

export function MobileCatalog({ brands, products, loading = false, selectedBrand = null, grid = false }: {
  brands: Brand[];
  products: MobileProduct[];
  loading?: boolean;
  selectedBrand?: Brand | null;
  grid?: boolean;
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
        ? variants.sort((a, b) => discountRate(b) - discountRate(a))[0]
        : selectVariant({ ...product, product_variants: variants });
      return [{ ...product, variant }];
    });
  if (sort === "low") visible.sort((a, b) => (a.variant?.price ?? Infinity) - (b.variant?.price ?? Infinity));
  if (sort === "high") visible.sort((a, b) => (b.variant?.price ?? -Infinity) - (a.variant?.price ?? -Infinity));
  if (sort === "discount") visible.sort((a, b) => discountRate(b.variant) - discountRate(a.variant));

  const variants = products.flatMap((product) => product.product_variants.filter((variant) => variant.is_active !== false));
  const ramOptions = [...new Set(variants.map((variant) => variant.ram_gb))].sort((a, b) => a - b);
  const storageOptions = [...new Set(variants.map((variant) => variant.storage_gb))].sort((a, b) => a - b);
  const filters = copyCatalogParams(params);
  const destination = filters.size ? "/all-mobiles?" + filters.toString() : "/all-mobiles";
  const heading = grid
    ? <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">All Mobiles</h1>
    : <div>
        <h2 data-reveal="pending" className="text-xl font-bold tracking-tight">All Mobiles</h2>
        {(query || selectedBrand) && <p className="mt-1 text-sm text-stone-600">{query ? "Results for “" + query + "”" : selectedBrand?.brand_name}</p>}
      </div>;

  return (
    <section id={grid ? undefined : "brand-mobiles"} className={grid ? "min-w-0" : "mt-6 min-w-0"}>
      <CatalogFilters heading={heading} brands={brands} ramOptions={ramOptions} storageOptions={storageOptions} />
      {grid && <p role="status" className="mb-4 text-sm text-neutral-600">
        {visible.length} matching {visible.length === 1 ? "mobile" : "mobiles"}
      </p>}
      {visible.length > 0 ? (
        grid ? (
          <div className="mobile-catalog-grid">
            {visible.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
          </div>
        ) : (
          <div className="catalog-frame">
            {[0, 1].map((rowIndex) => (
              <div key={rowIndex} role="region" tabIndex={0} aria-label={`Mobiles row ${rowIndex + 1}`} className="catalog-scroll catalog-discounts">
                {visible.filter((_, index) => index % 2 === rowIndex).map((product) => (
                  <ProductCard key={product.product_id} product={product} variant={product.variant} />
                ))}
              </div>
            ))}
          </div>
        )
      ) : <p role={loading ? "status" : undefined} className="p-4 text-sm text-neutral-600">
        {loading ? "Loading mobiles…" : "No mobiles match. Try clearing your filters."}
      </p>}
      {!grid && <div className="mt-3 flex justify-center"><SeeMoreLink href={destination} /></div>}
    </section>
  );
}
