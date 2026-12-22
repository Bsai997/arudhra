"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import "./all-mobiles.css";
import { PrizeWheel } from "./prize-wheel";
import { MobileCatalog, useMobileProducts } from "../catalog/mobile-catalog";
import { SeeMoreLink } from "../shared/see-more-link";
import { useDiscountScrollReveal } from "./use-discount-scroll-reveal";
import { selectDiscountedMobiles } from "@/lib/discounted-catalog";

import { ProductCard } from "../product/product-card";
import { HorizontalProductSection } from "./horizontal-product-section";

export { ProductCard } from "../product/product-card";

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

function DiscountsPoster() {
  const tile = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const element = tile.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      element.style.setProperty("--discount-poster-width", `${entry.contentRect.height * 894 / 1759}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Link ref={tile} href="/top-discounts" aria-label="Browse all Arudra Top Discounts" className="catalog-discounts-poster">
      <Image src="/promotions/top.png" alt="" fill loading="eager" sizes="180px" className="object-contain" />
    </Link>
  );
}

export function AllMobiles({ brands, loading, selectedBrand }: {
  brands: Brand[];
  loading: boolean;
  selectedBrand: Brand | null;
}) {
  const products = useMobileProducts(brands);
  const sections = useMemo(() => {
    const available = products.filter((product) => product.variant);
    const brandIs = (product: CatalogProduct, name: string) => product.brand_name.trim().toLowerCase() === name;
    return [
      { id: "iphones", title: "iPhones", products: available.filter((p) =>
        brandIs(p, "apple") && (/\biphone\b/i.test(p.product_name) || /(^|-)iphone(-|$)/i.test(p.slug))),
        empty: "No iPhones are available right now." },
      { id: "international-products", title: "International Products", products: [],
        empty: "No international products are listed yet." },
      { id: "samsung", title: "Samsung", products: available.filter((p) => brandIs(p, "samsung")),
        empty: "No Samsung phones are available right now." },
      { id: "second-hand-phones", title: "Second Hand Phones", products: [],
        empty: "No second-hand phones are listed yet." },
      { id: "xiaomi", title: "Xiaomi", products: available.filter((p) => brandIs(p, "xiaomi")),
        empty: "No Xiaomi phones are available right now." },
      { id: "nothing", title: "Nothing", products: available.filter((p) => brandIs(p, "nothing")),
        empty: "No Nothing phones are available right now." },
    ];
  }, [products]);
  const discounted = selectDiscountedMobiles(brands);
  const discountsRail = useDiscountScrollReveal(discounted.length);
  return (
    <>
      <section id="top-discounts" aria-labelledby="top-discounts-title" className="discounts-section mt-6 min-w-0">
        <h2 id="top-discounts-title" data-reveal="pending" className="discounts-heading text-xl font-bold tracking-tight">
          ARUDRA Top Discounts
        </h2>
        <div ref={discountsRail} className="discounts-product-rail">
          <div className="discounts-reveal-stage">
            <div className="catalog-scroll discounts-product-row" role="region" tabIndex={0} aria-label="Discounted mobiles row 1">
              <DiscountsPoster />
              {discounted.filter((_, index) => index % 2 === 1).map(({ product, variant }) => (
                <ProductCard key={product.product_id} product={product} variant={variant} discounted />
              ))}
            </div>
          </div>
          {discounted.length > 0 && (
            <div className="discounts-reveal-stage">
              <div className="catalog-scroll discounts-product-row" role="region" tabIndex={0} aria-label="Discounted mobiles row 2">
                {discounted.filter((_, index) => index % 2 === 0).map(({ product, variant }) => (
                  <ProductCard key={product.product_id} product={product} variant={variant} discounted />
                ))}
              </div>
            </div>
          )}
        </div>
        {!discounted.length && <p className="text-sm text-neutral-600">{loading ? "Loading offers…" : "No discounted mobiles right now."}</p>}
        <SeeMoreLink href="/top-discounts" />
      </section>
      <PrizeWheel />
      {sections.map((section) => <HorizontalProductSection key={section.id} {...section} loading={loading} />)}
      <MobileCatalog brands={brands} products={products} loading={loading} selectedBrand={selectedBrand} />
      <HorizontalProductSection id="special-gadgets" title="Special Gadgets" products={[]} loading={loading}
        empty="No gadgets or accessories are listed yet." />
    </>
  );
}
