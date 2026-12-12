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
      ? "group flex min-w-0 flex-1 flex-row-reverse items-center gap-2 p-2.5 sm:gap-4 sm:p-4"
      : "catalog-card product-card shrink-0 snap-start"}>
      <Link href={href} aria-label={product.product_name} className={featured
        ? "block h-28 w-[42%] shrink-0 overflow-hidden sm:h-40 lg:h-48"
        : "product-card-image h-28 sm:h-32"}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className={featured ? "h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-250 motion-safe:group-hover:scale-[1.03]" : undefined} loading={featured ? "eager" : "lazy"} />
        ) : (
          <span aria-hidden="true" className={featured ? "flex h-full w-full items-center justify-center rounded-xl bg-orange-50 text-xs font-medium text-orange-800" : "text-xs font-medium text-orange-800"}>Image not added</span>
        )}
      </Link>
      <div className={featured ? "min-w-0 flex-1" : "product-card-info"}>
        <h3 className="line-clamp-2 text-sm font-semibold leading-tight sm:text-base">
          <Link href={href} className="hover:underline">{product.product_name}</Link>
        </h3>
        {variant && <p className="product-card-spec mt-1 text-xs text-neutral-600">
          {featured && variant.color && `${variant.color} · `}{variant.ram_gb} GB RAM · {variant.storage_gb} GB
        </p>}
        <div className="mt-auto pt-1">
          <div className={featured ? undefined : "product-card-mrp-slot"}>{variant && mrp != null && mrp > variant.price && <p className="product-card-mrp text-xs text-neutral-600 line-through">{currency.format(mrp)}</p>}</div>
          {variant && (
            <span className="my-0.5 inline-flex h-[21px] w-[94px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#F26921] bg-white text-xs font-semibold text-[#F26921]">
              Arudra&apos;s price
            </span>)}
          <p className="text-lg font-bold leading-tight tracking-tight tabular-nums product-card-price text-black sm:text-2xl">{variant ? currency.format(variant.price) : "Unavailable"}</p>
          <div className={featured ? undefined : "product-card-savings-slot"}>{variant && mrp != null && mrp > variant.price && (
            <p className="product-card-positive text-xs font-semibold text-green-800">Save {currency.format(mrp - variant.price)}</p>
          )}</div>
          {variant && (!featured || inStock) && <AddToCartButton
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
            className={featured ? "mt-1.5 w-fit" : "mt-1.5 w-full"}
          />}
          {variant && <p className={inStock ? "mt-2 product-card-positive text-xs text-green-800" : "mt-2 text-xs text-neutral-600"}>{inStock ? "In stock" : "Out of stock"}</p>}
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
        <Image data-reveal="pending" src="/promotions/accessories-bundle.png" loading="eager" alt="Arudra Mega Offers" width={654} height={644} sizes="25vw" className="h-auto w-full self-center" />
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
        <div className="discounts-layout">
          <div className="discounts-poster" data-reveal="pending">
            <Image src="/promotions/top-discounts.png" alt="Arudra&apos;s Top Discounts" width={560} height={960} sizes="(max-width: 767px) 26vw, 224px" />
          </div>
          {discounted.length > 0 ? (
            <div role="region" tabIndex={0} aria-label="Discounted mobiles" className="catalog-scroll catalog-discounts discounts-rail">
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
