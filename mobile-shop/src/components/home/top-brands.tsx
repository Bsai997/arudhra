"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AllMobiles, type Brand } from "@/components/home/all-mobiles";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";
import { ReviewVideos } from "@/components/home/review-videos";

import { BrandLogoLoop } from "./brand-logo-loop";

export function TopBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const router = useRouter();
  const params = useSearchParams();
  const selectedBrandId = Number(params.get("brand")) || null;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBrands() {
      try {
        const catalog = await loadStorefrontCatalog();
        setBrands(catalog);
      } catch (error) {
        console.error("Unable to load brands:", error);
      } finally {
        setLoading(false);
      }
    }

    loadBrands();
  }, []);

  const selectedBrand =
    brands.find((brand) => brand.brand_id === selectedBrandId) ?? null;

  function selectBrand(brandId: number | null) {
    const next = new URLSearchParams(params.toString());
    if (!brandId || brandId === selectedBrandId) next.delete("brand");
    else next.set("brand", String(brandId));
    const query = next.toString();
    router.push(`/${query ? `?${query}` : ""}#brand-mobiles`);
  }

  return (
    <div>
      <AllMobiles
        brands={brands}
        loading={loading}
        selectedBrand={selectedBrand}

      />

      <ReviewVideos />

      <section id="brands" className="mt-5 py-3">
        <h2 data-reveal="pending" data-reveal-delay="section" className="mb-3 text-center text-xl font-semibold tracking-tight sm:text-3xl">Top Brand in ARUDRA Mobiles</h2>

        {loading ? (
          <p className="text-center text-sm text-slate-500">Loading brands...</p>
        ) : brands.length === 0 ? (
          <p className="text-center text-sm text-slate-500">No brands available.</p>
        ) : (
          <BrandLogoLoop
            logos={brands.map((brand) => ({ id: brand.brand_id, name: brand.brand_name, src: brand.logo_url }))}
            selected={selectedBrandId}
            onSelect={selectBrand}
          />
        )}
      </section>
    </div>
  );
}
