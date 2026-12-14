"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type SearchVariant = {
  variant_id: number;
  price: number;
  is_active: boolean | null;
  stock_quantity: number;
};

type SearchProduct = {
  product_id: number;
  product_name: string;
  slug: string;
  brand_id: number;
  brands: { brand_name: string };
  product_variants: SearchVariant[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function lowestPrice(variants: SearchVariant[]) {
  const active = variants.filter((variant) => variant.is_active !== false);
  return active.length
    ? Math.min(...active.map((variant) => Number(variant.price)))
    : null;
}

export function StorefrontSearch() {
  return (
    <Suspense fallback={<div className="storefront-search-shell"><div className="storefront-search" /></div>}>
      <SearchWithLocation />
    </Suspense>
  );
}

function SearchWithLocation() {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = pathname === "/search" ? params.get("q") ?? "" : "";
  return <SearchBox key={query} initialQuery={query} />;
}

function SearchBox({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [open, setOpen] = useState(false);
  const requestId = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;

    const currentRequestId = ++requestId.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMessage("");
      const supabase = createClient();
      const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;

      try {
        const [brandResponse, nameResponse] = await Promise.all([
          supabase.from("brands").select("brand_id").ilike("brand_name", pattern),
          supabase
            .from("products")
            .select(`
              product_id,
              product_name,
              slug,
              brand_id,
              brands (brand_name),
              product_variants (variant_id, price, is_active, stock_quantity)
            `)
            .eq("is_active", true)
            .ilike("product_name", pattern)
            .order("product_name")
            .limit(8),
        ]);
        if (brandResponse.error) throw brandResponse.error;
        if (nameResponse.error) throw nameResponse.error;

        const brandIds = (brandResponse.data ?? []).map((brand) => brand.brand_id);
        let brandProducts: SearchProduct[] = [];
        if (brandIds.length > 0) {
          const { data, error } = await supabase
            .from("products")
            .select(`
              product_id,
              product_name,
              slug,
              brand_id,
              brands (brand_name),
              product_variants (variant_id, price, is_active, stock_quantity)
            `)
            .eq("is_active", true)
            .in("brand_id", brandIds)
            .order("product_name")
            .limit(8);
          if (error) throw error;
          brandProducts = (data ?? []) as unknown as SearchProduct[];
        }

        if (currentRequestId !== requestId.current) return;
        const uniqueProducts = new Map<number, SearchProduct>();
        for (const product of [
          ...((nameResponse.data ?? []) as unknown as SearchProduct[]),
          ...brandProducts,
        ]) {
          uniqueProducts.set(product.product_id, product);
        }
        setResults(Array.from(uniqueProducts.values()).slice(0, 8));
      } catch (error) {
        if (currentRequestId !== requestId.current) return;
        console.error("Unable to search products:", error);
        setResults([]);
        setErrorMessage("Search is temporarily unavailable. Please try again.");
      } finally {
        if (currentRequestId === requestId.current) setLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  function openProduct(product: SearchProduct) {
    setOpen(false);
    setQuery("");
    router.push(`/product/${product.slug}`);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpen(false);
    const term = query.trim();
    router.push(term ? `/search?${new URLSearchParams({ q: term })}` : "/search");
  }

  return (
    <div ref={containerRef} className="storefront-search-shell">
      <form action="/search" role="search" className="storefront-search" onSubmit={handleSubmit}>
        <input
          type="search"
          role="combobox"
          name="q"
          aria-label="Search mobiles"
          aria-expanded={open && query.trim().length >= 2}
          aria-controls="storefront-search-results"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          placeholder='Search in "Arudhra Mobiles"'
          // className="placeholder:font-bold" 
          value={query}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
          onChange={(event) => {
            const value = event.target.value;
            requestId.current += 1;
            setQuery(value);
            setOpen(true);
            setResults([]);
            setErrorMessage("");
            setLoading(value.trim().length >= 2);
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              requestId.current += 1;
              setQuery("");
              setResults([]);
              setLoading(false);
              setErrorMessage("");
              setOpen(false);
            }}
            className="text-lg text-slate-500"
          >
            ×
          </button>
        )}
        <button type="submit" aria-label="Search">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="11" cy="11" r="6" />
            <path d="m16 16 4 4" />
          </svg>
        </button>
      </form>

      {open && query.trim().length >= 2 && (
        <div
          id="storefront-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 shadow-xl"
        >
          {loading ? (
            <p className="px-4 py-3 text-sm text-slate-500">Searching phones...</p>
          ) : errorMessage ? (
            <p role="alert" className="px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">
              No matching phones found.
            </p>
          ) : (
            results.map((product) => {
              const price = lowestPrice(product.product_variants ?? []);
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  key={product.product_id}
                  onClick={() => openProduct(product)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-orange-50 focus-visible:bg-orange-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {product.product_name}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {isRecord(product.brands) &&
                      typeof product.brands.brand_name === "string"
                        ? product.brands.brand_name
                        : "Mobile"}
                    </span>
                  </span>
                  {price !== null && Number.isFinite(price) && (
                    <span className="shrink-0 text-sm font-bold text-green-700">
                      ₹{price.toLocaleString("en-IN")}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
