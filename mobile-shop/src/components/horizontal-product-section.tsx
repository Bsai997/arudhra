"use client";

import Link from "next/link";
import { useRef } from "react";
import type { CatalogProduct, Variant } from "./all-mobiles";
import { ProductCard } from "./product-card";

type SectionProduct = CatalogProduct & { variant?: Variant };

export function HorizontalProductSection({ id, title, products, href, loading, empty }: {
  id: string;
  title: string;
  products: SectionProduct[];
  href?: string;
  loading: boolean;
  empty: string;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const hasProducts = products.length > 0;

  return (
    <section id={id} aria-labelledby={id + "-title"} className="mt-6 min-w-0">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <h2 id={id + "-title"} className="text-xl font-bold tracking-tight">{title}</h2>
        {href && <Link href={href}>See More</Link>}
      </div>
      {hasProducts ? (
        <div ref={railRef} id={id + "-rail"} role="region" aria-label={title + " products"} tabIndex={0} className="catalog-scroll product-section-rail">
          {products.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} showStockAction />)}
        </div>
      ) : <p role={loading ? "status" : undefined} className="text-sm text-neutral-600">
        {loading ? "Loading products…" : empty}
      </p>}
    </section>
  );
}
