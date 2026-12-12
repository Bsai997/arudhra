"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AddToCartButton } from "@/components/product-actions";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";
import type { Brand, Variant } from "./all-mobiles";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

type RelatedProductsProps = {
  currentProductId: number;
  brandId: number;
  reference?: Pick<Variant, "price" | "ram_gb" | "storage_gb"> | null;
};

export function RelatedProducts({ currentProductId, brandId, reference }: RelatedProductsProps) {
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [edges, setEdges] = useState({ previous: false, next: false });
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    loadStorefrontCatalog().then((catalog) => {
      if (active) setBrands(catalog);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);

  function distance(variant: Variant) {
    if (!reference) return variant.price;
    const priceGap = Math.abs(variant.price - reference.price) / Math.max(1, reference.price);
    const specificationGap = Number(variant.ram_gb !== reference.ram_gb) + Number(variant.storage_gb !== reference.storage_gb);
    return priceGap + specificationGap * .25;
  }

  const products = (brands ?? []).flatMap((brand) => brand.products.flatMap((product) => {
    if (product.is_active === false || product.product_id === currentProductId) return [];
    const variant = product.product_variants
      .filter((item) => item.is_active !== false && (item.stock_quantity ?? 0) > 0)
      .sort((a, b) => distance(a) - distance(b) || a.variant_id - b.variant_id)[0];
    return variant ? [{ product, brand, variant }] : [];
  })).sort((a, b) => Number(b.brand.brand_id === brandId) - Number(a.brand.brand_id === brandId)
    || distance(a.variant) - distance(b.variant) || a.product.product_id - b.product.product_id);
  const count = products.length;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    function updateEdges() {
      if (!rail) return;
      const previous = rail.scrollLeft > 2;
      const next = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2;
      setEdges((current) => current.previous === previous && current.next === next ? current : { previous, next });
    }

    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(rail);
    rail.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", updateEdges);
    };
  }, [count]);

  function scroll(direction: number) {
    const rail = railRef.current;
    if (!rail) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({ left: direction * rail.clientWidth * .85, behavior: reducedMotion ? "instant" : "smooth" });
  }

  if (brands && !count) return null;

  return (
    <section className="similar-mobiles" aria-labelledby="similar-mobiles-title">
      <div className="similar-heading">
        <h2 id="similar-mobiles-title" className="text-lg font-bold tracking-tight sm:text-xl">Similar Mobiles</h2>
        {(edges.previous || edges.next) && (
          <div className="similar-nav">
            <button type="button" aria-controls="similar-mobiles-rail" disabled={!edges.previous} onClick={() => scroll(-1)}>Previous</button>
            <button type="button" aria-controls="similar-mobiles-rail" disabled={!edges.next} onClick={() => scroll(1)}>Next</button>
          </div>
        )}
      </div>
      {!brands ? <p className="text-sm text-stone-600" role="status">{failed ? "Similar mobiles are currently unavailable." : "Loading similar mobiles…"}</p> : (
        <div ref={railRef} id="similar-mobiles-rail" className="similar-rail" role="region" aria-label="Scrollable similar mobiles" tabIndex={0}>
          {products.map(({ product, brand, variant }) => {
            const imageUrl = variant.image_url ?? "";
            const mrp = variant.mrp_price;
            const savings = Math.max(0, (mrp ?? variant.price) - variant.price);
            const href = "/product/" + product.slug;
            return (
              <article key={product.product_id} className="similar-card product-card">
                <Link href={href} className="product-card-image h-28 sm:h-32" aria-label={product.product_name}>
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl} alt="" loading="lazy" />
                  ) : <span className="text-xs text-stone-600">Image unavailable</span>}
                </Link>
                <div className="product-card-info">
                  <p className="product-card-spec text-xs">{brand.brand_name}</p>
                  <h3 className="line-clamp-2 text-sm font-bold"><Link href={href} className="hover:underline">{product.product_name}</Link></h3>
                  <p className="product-card-spec mt-1 text-xs">{variant.ram_gb} GB RAM · {variant.storage_gb} GB</p>
                  <div className="mt-auto pt-2">
                    <div className="product-card-mrp-slot text-xs">{mrp != null && <p className="product-card-mrp">MRP <span className={savings ? "line-through" : undefined}>{currency.format(mrp)}</span></p>}</div>
                    <p className="product-card-label">Arudra&apos;s price</p>
                    <p className="product-card-price text-base font-bold tabular-nums">{currency.format(variant.price)}</p>
                    <div className="product-card-savings-slot text-xs">{savings > 0 && <p className="product-card-positive font-semibold">Save {currency.format(savings)}</p>}</div>
                  </div>
                  <AddToCartButton item={{
                    variantId: variant.variant_id,
                    productId: product.product_id,
                    productName: product.product_name,
                    brandName: brand.brand_name,
                    imageUrl,
                    ramGb: variant.ram_gb,
                    storageGb: variant.storage_gb,
                    price: variant.price,
                    mrpPrice: mrp ?? variant.price,
                  }} className="mt-2 w-full" />
                  <p className="product-card-positive mt-2 text-xs">In stock</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
