"use client";

import { useEffect, useState } from "react";
import { AllMobiles, type Brand } from "@/components/all-mobiles";
import { createClient } from "@/lib/supabase/client";

const brandOrder = ["apple", "samsung", "realme", "oneplus", "motorola", "vivo", "xiaomi", "huawei", "tecno", "infinix"];
const circularLogos = new Set(["xiaomi", "tecno", "infinix"]);

function brandPosition(name: string) {
  const position = brandOrder.indexOf(name.trim().toLowerCase());
  return position < 0 ? brandOrder.length : position;
}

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
              color,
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
        setBrands(((data as Brand[]) ?? []).sort((a, b) => brandPosition(a.brand_name) - brandPosition(b.brand_name)));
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

      <section id="brands" className="mt-5 py-3">
        <h2 className="mb-2 text-center text-xl font-semibold sm:text-3xl">Top Brand in ARUDRA Mobiles</h2>

        {loading ? (
          <p className="text-center text-sm text-slate-500">Loading brands...</p>
        ) : brands.length === 0 ? (
          <p className="text-center text-sm text-slate-500">No brands available.</p>
        ) : (
          <div className="grid grid-cols-5 gap-1 sm:gap-4">
            {brands.map((brand) => (
              <button
                type="button"
                key={brand.brand_id}
                onClick={() => selectBrand(brand.brand_id)}
                aria-pressed={selectedBrandId === brand.brand_id}
                className={`flex h-14 min-w-0 items-center justify-center rounded-xl p-1 transition hover:bg-orange-50 sm:h-24 sm:p-2 ${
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
                    className={circularLogos.has(brand.brand_name.trim().toLowerCase()) ? "aspect-square h-full max-w-full rounded-full object-contain" : "max-h-[75%] max-w-full object-contain"}
                    onError={() =>
                      setBrokenLogoIds((current) => {
                        const next = new Set(current);
                        next.add(brand.brand_id);
                        return next;
                      })
                    }
                  />
                ) : (
                  <span className="text-[clamp(.55rem,2.4vw,1rem)] font-bold">{brand.brand_name}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
