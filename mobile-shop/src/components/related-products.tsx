"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AddToCartButton } from "@/components/product-actions";
import { createClient } from "@/lib/supabase/client";

type RelatedVariant = {
  variant_id: number;
  ram_gb: number;
  storage_gb: number;
  color: string | null;
  price: number;
  mrp_price: number | null;
  image_url: string | null;
  stock_quantity: number;
  is_active: boolean | null;
};

type RelatedProduct = {
  product_id: number;
  product_name: string;
  slug: string;
  brands: { brand_name: string };
  product_variants: RelatedVariant[];
};

type RelatedProductsProps = {
  currentProductId: number;
};

const PAGE_SIZE = 10;

function shuffleProducts(products: RelatedProduct[]) {
  const shuffled = [...products];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function getDisplayVariant(variants: RelatedVariant[]) {
  const active = variants
    .filter((variant) => variant.is_active !== false)
    .sort((first, second) => first.price - second.price);
  return active.find((variant) => variant.stock_quantity > 0) ?? active[0];
}

export function RelatedProducts({
  currentProductId,
}: RelatedProductsProps) {
  const [products, setProducts] = useState<RelatedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const fetchPage = useCallback(
    async (offset: number) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select(`
          product_id,
          product_name,
          slug,
          brands (brand_name),
          product_variants (
            variant_id,
            ram_gb,
            storage_gb,
            color,
            price,
            mrp_price,
            image_url,
            stock_quantity,
            is_active
          )
        `)
        .eq("is_active", true)
        .neq("product_id", currentProductId)
        .order("product_id")
        .range(offset, offset + PAGE_SIZE - 1);

      if (error) throw error;
      return shuffleProducts((data ?? []) as unknown as RelatedProduct[]);
    },
    [currentProductId],
  );

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErrorMessage("");

      try {
        const page = await fetchPage(offset);
        setProducts((current) => (append ? [...current, ...page] : page));
        setHasMore(page.length === PAGE_SIZE);
      } catch (error) {
        console.error("Unable to load related products:", error);
        setErrorMessage("Unable to load more products. Please try again.");
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    let active = true;
    loadingRef.current = true;

    async function loadInitialPage() {
      try {
        const page = await fetchPage(0);
        if (!active) return;
        setProducts(page);
        setHasMore(page.length === PAGE_SIZE);
      } catch (error) {
        if (!active) return;
        console.error("Unable to load related products:", error);
        setErrorMessage("Unable to load more products. Please try again.");
      } finally {
        if (active) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    }

    void loadInitialPage();
    return () => {
      active = false;
      loadingRef.current = false;
    };
  }, [fetchPage]);

  const loadNextPage = useCallback(() => {
    if (loadingRef.current || loading || loadingMore || !hasMore || errorMessage) return;
    void loadPage(products.length, true);
  }, [errorMessage, hasMore, loadPage, loading, loadingMore, products.length]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadNextPage();
      },
      { rootMargin: "200px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextPage]);

  if (!loading && products.length === 0 && !errorMessage) return null;

  return (
    <section
      aria-label="Similar searches"
      className="mx-auto max-w-6xl rounded-3xl bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 className="mb-4 text-xl font-black sm:text-2xl">Similar Searches</h2>

      {loading && products.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Loading related products...
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((product) => {
            const variant = getDisplayVariant(product.product_variants ?? []);
            const imageUrl = variant?.image_url || "/phone-placeholder.svg";
            const inStock = (variant?.stock_quantity ?? 0) > 0;
            const hasDiscount =
              variant?.mrp_price != null && variant.mrp_price > variant.price;

            return (
              <article
                key={product.product_id}
                className="group flex min-w-0 flex-col rounded-2xl border border-stone-200 p-3 shadow-sm transition-shadow hover:shadow-md"
              >
                <Link
                  href={`/product/${product.slug}`}
                  aria-label={product.product_name}
                  className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#fdf1e9] p-3 sm:h-44"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={product.product_name}
                    loading="lazy"
                    className="h-full w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105"
                  />
                </Link>
                <h3 className="mt-3 line-clamp-2 min-h-10 text-sm font-bold sm:text-base">
                  <Link href={`/product/${product.slug}`} className="hover:underline">
                    {product.product_name}
                  </Link>
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {product.brands.brand_name}
                </p>
                {variant && (
                  <p className="mt-1 text-xs text-slate-500">
                    {variant.ram_gb} GB RAM · {variant.storage_gb} GB
                    {variant.color ? ` · ${variant.color}` : ""}
                  </p>
                )}
                <div className="mt-auto pt-2">
                  {hasDiscount && (
                    <p className="text-xs text-slate-500 line-through">
                      ₹{variant.mrp_price!.toLocaleString("en-IN")}
                    </p>
                  )}
                  <p className="text-lg font-black text-green-700">
                    {variant
                      ? `₹${variant.price.toLocaleString("en-IN")}`
                      : "Unavailable"}
                  </p>
                  {variant && inStock ? (
                    <AddToCartButton
                      item={{
                        variantId: variant.variant_id,
                        productId: product.product_id,
                        productName: product.product_name,
                        brandName: product.brands.brand_name,
                        imageUrl,
                        ramGb: variant.ram_gb,
                        storageGb: variant.storage_gb,
                        price: variant.price,
                        mrpPrice: variant.mrp_price ?? variant.price,
                      }}
                      className="mt-2 w-full rounded-full bg-[#F26921] px-3 py-2 text-sm font-bold text-white hover:bg-[#DE5E1C] focus-visible:outline-2 focus-visible:outline-orange-700 disabled:opacity-50"
                    />
                  ) : variant ? (
                    <p className="mt-2 text-sm text-slate-500">Out of stock</p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div ref={sentinelRef} aria-hidden="true" className="h-1" />
      {loadingMore && (
        <p className="py-4 text-center text-sm text-slate-500">Loading more phones...</p>
      )}
      {errorMessage && (
        <div className="py-4 text-center">
          <p role="alert" className="text-sm text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadPage(products.length, products.length > 0)}
            className="mt-2 text-sm font-semibold text-orange-700 underline"
          >
            Try again
          </button>
        </div>
      )}
    </section>
  );
}
