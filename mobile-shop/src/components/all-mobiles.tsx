"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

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
      : "group flex w-40 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm transition-shadow hover:shadow-md focus-within:border-orange-300 sm:w-[29%] sm:min-w-40"}>
      <Link href={href} aria-label={product.product_name} className={featured
        ? "block h-28 w-[42%] shrink-0 sm:h-40 lg:h-48"
        : "block h-28 overflow-hidden rounded-xl bg-[#FDF1E9] p-2 sm:h-36 lg:h-40"}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" loading={featured ? "eager" : "lazy"} />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full items-center justify-center rounded-xl bg-orange-50 text-xs font-medium text-orange-800">Image not added</span>
        )}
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
            <span className="my-0.5 inline-flex h-[21px] w-[94px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#F26921] bg-[wh] text-xs font-semibold text-[#F26921]">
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
            className={`mt-1.5 min-h-10 rounded-full bg-[#F26921] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#DE5E1C] active:bg-[#C95215] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${featured ? "w-fit" : "w-full"}`}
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
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const brandId = params.get("brand");
  const ram = params.get("ram");
  const storage = params.get("storage");
  const maxPrice = Number(params.get("maxPrice")) || 0;
  const inStock = params.get("stock") === "1";
  const sort = params.get("sort") ?? "";
  const filtering = Boolean(query || brandId || ram || storage || maxPrice || inStock || sort);
  const matchesVariant = (variant: Variant) =>
    variant.is_active !== false &&
    (!ram || variant.ram_gb === Number(ram)) &&
    (!storage || variant.storage_gb === Number(storage)) &&
    (!maxPrice || variant.price <= maxPrice) &&
    (!inStock || (variant.stock_quantity ?? 0) > 0) &&
    (sort !== "discount" || (variant.mrp_price ?? 0) > variant.price);
  const discount = (variant?: Variant) =>
    variant?.mrp_price && variant.mrp_price > variant.price
      ? (variant.mrp_price - variant.price) / variant.mrp_price : 0;
  const products = brands.flatMap((brand) => brand.products
    .filter((product) => product.is_active !== false)
    .map((product) => ({ ...product, brand_name: brand.brand_name, brandId: brand.brand_id, variant: selectVariant({ ...product, brand_name: brand.brand_name }) })));
  const featured = products.find((product) => /iphone 18 pro/i.test(product.product_name) && (product.variant?.stock_quantity ?? 0) > 0)
    ?? products.find((product) => (product.variant?.stock_quantity ?? 0) > 0);
  const needsVariant = Boolean(ram || storage || maxPrice || inStock || sort === "discount");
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
      <section id="deals" aria-label="Mega offers" className="grid grid-cols-[min(26%,15rem)_minmax(0,1fr)] gap-2 sm:gap-3">
        <Image data-reveal="pending" src="/promotions/accessories-bundle.png" alt="Arudra Mega Offers" width={654} height={644} sizes="25vw" className="h-auto w-full self-center" />
        <div className="flex min-h-32 flex-col overflow-hidden rounded-2xl border-2 border-[#FFDD00] bg-orange-50/30 sm:flex-row">
          {featured ? <ProductCard product={featured} variant={featured.variant} featured /> : <p className="m-auto p-3 text-sm">{loading ? "Loading featured offer…" : "Featured offers are currently unavailable."}</p>}
          <div role="group" aria-label="Featured accessories" data-reveal="pending" data-reveal-delay="section" className="flex items-center justify-center gap-3 bg-[#FF681F] px-2 py-2 sm:w-[30%] sm:shrink-0 sm:flex-col sm:gap-0 sm:rounded-l-[24%] sm:px-4">
            <Image src="/promotions/meta-glasses.png" alt="Meta Glasses" width={388} height={134} sizes="(max-width: 639px) 72px, 140px" className="h-auto w-[32%] max-w-36 sm:w-[80%]" />
            <Image src="/promotions/speaker.png" alt="Portable speaker" width={415} height={415} sizes="(max-width: 639px) 80px, 170px" className="-my-4 h-auto w-[37%] max-w-44 sm:w-full" />
            <Image src="/promotions/adapter.png" alt="Wall charger" width={224} height={224} sizes="(max-width: 639px) 42px, 80px" className="h-auto w-[19%] max-w-20 sm:w-[52%]" />
          </div>
        </div>
      </section>
      <section id="brand-mobiles" aria-label="Mobile catalog" className="mt-6 min-w-0">
        <h2 className="text-xl font-bold tracking-tight">{query ? `Results for “${query}”` : "Explore mobiles"}</h2>
        <form key={params.toString()} action="/#brand-mobiles" aria-label="Catalog filters" className="catalog-filters my-3">
          {query && <input type="hidden" name="q" value={query} />}
          <label>Brand<select name="brand" defaultValue={brandId ?? ""}><option value="">All brands</option>{brands.map((brand) => <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>)}</select></label>
          <label>RAM<select name="ram" defaultValue={ram ?? ""}><option value="">Any RAM</option>{ramOptions.map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
          <label>Storage<select name="storage" defaultValue={storage ?? ""}><option value="">Any storage</option>{storageOptions.map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
          <label>Max price (₹)<input type="number" name="maxPrice" min="0" defaultValue={maxPrice || ""} placeholder="Any price" /></label>
          <label>Sort by<select name="sort" defaultValue={sort}><option value="">Default</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="discount">Biggest discount</option></select></label>
          <label className="catalog-stock"><input type="checkbox" name="stock" value="1" defaultChecked={inStock} /> In stock only</label>
          <button className="catalog-apply" type="submit">Apply filters</button>
          {filtering && <Link href="/#brand-mobiles" className="self-center text-sm font-semibold text-orange-800 underline">Clear filters</Link>}
        </form>
        {/* {!loading && <p className="mb-3 text-sm text-stone-600">{visible.length} {visible.length === 1 ? "mobile" : "mobiles"} in the displayed catalog</p>} */}
        <div className="grid min-w-0 grid-cols-[minmax(76px,min(22%,11rem))_minmax(0,1fr)] gap-2 sm:gap-4">
          <a href="#deals" aria-label="Shop top offers" data-reveal="pending" data-reveal-delay="section" className="self-start rounded-xl focus-visible:outline-2 focus-visible:outline-orange-700">
            <Image src="/promotions/top-discounts.png" alt="" width={560} height={960} sizes="22vw" className="h-auto w-full" />
          </a>
          <div className="min-w-0">
            {selectedBrand && <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-semibold">{selectedBrand.brand_name} Mobiles</h2>
              <button type="button" onClick={onShowAll} className="text-sm text-orange-800 underline">Show all</button>
            </div>}
            {visible.length > 0 ? <div role="region" tabIndex={0} aria-label="Scrollable product cards" className="flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3">
              {visible.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} />)}
            </div> : <p className="p-4 text-sm text-neutral-600">{loading ? "Loading mobiles…" : "No mobiles match. Try clearing your filters."}</p>}
          </div>
        </div>
      </section>
    </>
  );
}
