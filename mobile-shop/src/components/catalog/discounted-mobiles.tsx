"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ProductCard, type Brand } from "../home/all-mobiles";
import { CatalogFilters, readCatalogFilters } from "./catalog-filters";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";
import { isDiscountedVariant, selectDiscountedMobiles } from "@/lib/discounted-catalog";

export function DiscountsHeading() {
  return <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">ARUDRA Top Discounts</h1>;
}

export function DiscountedMobiles() {
  const params = useSearchParams();
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadStorefrontCatalog().then((catalog) => {
      if (active) setBrands(catalog);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);

  if (!brands) {
    return <>
      <DiscountsHeading />
      {failed
        ? <p role="alert" className="mt-4">Unable to load Top Discounts. Refresh to try again.</p>
        : <p role="status" className="mt-4">Loading discounted mobiles…</p>}
    </>;
  }

  const eligibleBrands = brands.filter((brand) => brand.products.some((product) =>
    product.is_active !== false && product.product_variants.some(isDiscountedVariant)));
  const eligibleVariants = eligibleBrands.flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .flatMap((product) => product.product_variants.filter(isDiscountedVariant)));
  const options = (key: "ram_gb" | "storage_gb") =>
    [...new Set(eligibleVariants.map((variant) => variant[key]))].sort((a, b) => a - b);
  const { brand, ram, storage, minPrice, maxPrice, stock, sort } = readCatalogFilters(params);
  const count = selectDiscountedMobiles(eligibleBrands).length;
  const mobiles = selectDiscountedMobiles(
    eligibleBrands.filter((item) => !brand || String(item.brand_id) === brand),
    sort,
    (variant) => (!ram || String(variant.ram_gb) === ram)
      && (!storage || String(variant.storage_gb) === storage)
      && (!minPrice || variant.price >= minPrice)
      && (!maxPrice || variant.price <= maxPrice)
      && (!stock || (variant.stock_quantity ?? 0) > 0),
  );

  return <>
    <CatalogFilters
      heading={<DiscountsHeading />}
      brands={eligibleBrands}
      ramOptions={options("ram_gb")}
      storageOptions={options("storage_gb")}
      discountSorts
    />
    <p role="status" className="mb-4 text-sm text-neutral-600">
      {count} discounted {count === 1 ? "mobile" : "mobiles"}
      {mobiles.length !== count && ` · ${mobiles.length} matching filters`}
    </p>
    {mobiles.length ? (
      <div className="discounts-page-grid">
        {mobiles.map(({ product, variant }) => (
          <ProductCard key={product.product_id} product={product} variant={variant} discounted />
        ))}
      </div>
    ) : <p>{count ? "No discounted mobiles match your filters." : "No discounted mobiles are available right now."}</p>}
  </>;
}
