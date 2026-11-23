"use client";

import { useEffect, useState } from "react";
import { AllMobiles, type Brand } from "@/components/all-mobiles";
import { createClient } from "@/lib/supabase/client";

export function TopBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);
  const [brokenLogoIds, setBrokenLogoIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBrands() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("brands")
        .select(`
          brand_id,
          brand_name,
          logo_url,
          products (
            product_id,
            product_name,
            slug,
            is_active,
            product_variants (
              variant_id,
              ram_gb,
              storage_gb,
              price,
              mrp_price,
              image_url,
              stock_quantity,
              is_active
            )
          )
        `)
        .order("brand_name");

      if (error) {
        console.error("Unable to load brands:", error.message);
      } else {
        setBrands((data as Brand[]) ?? []);
      }

      setLoading(false);
    }

    loadBrands();
  }, []);

  const selectedBrand =
    brands.find((brand) => brand.brand_id === selectedBrandId) ?? null;

  function selectBrand(brandId: number) {
    setSelectedBrandId((current) => (current === brandId ? null : brandId));
    window.setTimeout(() => {
      document
        .getElementById("brand-mobiles")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  return (
    <div>
      <AllMobiles
        brands={brands}
        loading={loading}
        selectedBrand={selectedBrand}
        onShowAll={() => setSelectedBrandId(null)}
      />

      <section className="mt-5 rounded-2xl bg-white px-4 py-6">
        <h2 className="mb-5 text-center text-xl font-black">Top Brands</h2>

        {loading ? (
          <p className="text-center text-sm text-slate-500">Loading brands...</p>
        ) : brands.length === 0 ? (
          <p className="text-center text-sm text-slate-500">No brands available.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {brands.map((brand) => (
              <button
                type="button"
                key={brand.brand_id}
                onClick={() => selectBrand(brand.brand_id)}
                aria-pressed={selectedBrandId === brand.brand_id}
                className={`flex h-35 items-center justify-center rounded-xl  bg-white p-3 transition hover:border-orange-400 hover:shadow-md ${
                  selectedBrandId === brand.brand_id
                    ? "border-orange-500 ring-2 ring-orange-100"
                    : "border-slate-200"
                }`}
              >
                {brand.logo_url && !brokenLogoIds.has(brand.brand_id) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={brand.logo_url}
                    alt={brand.brand_name}
                    className="max-h-29 max-w-full object-contain border-radius: 90px rounded-full"
                    onError={() =>
                      setBrokenLogoIds((current) => {
                        const next = new Set(current);
                        next.add(brand.brand_id);
                        return next;
                      })
                    }
                  />
                ) : (
                  <span className="font-black">{brand.brand_name}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
