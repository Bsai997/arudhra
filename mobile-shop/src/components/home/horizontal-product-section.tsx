"use client";

import { SeeMoreLink } from "../shared/see-more-link";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct, Variant } from "./all-mobiles";
import { ProductCard } from "../product/product-card";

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
  const [edges, setEdges] = useState({ previous: false, next: false });
  const hasProducts = products.length > 0;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    function update() {
      if (!rail) return;
      const previous = rail.scrollLeft > 5;
      const next = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2;
      setEdges((current) => current.previous === previous && current.next === next ? current : { previous, next });
    }
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    rail.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", update);
    };
  }, [products.length]);

  function scroll(direction: number) {
    const rail = railRef.current;
    if (!rail) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({ left: direction * rail.clientWidth * .85, behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <section id={id} aria-labelledby={id + "-title"} className="mt-6 min-w-0">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <h2 id={id + "-title"} className="text-xl font-bold tracking-tight">{title}</h2>
        <div className="flex items-center gap-2">
          {hasProducts && (edges.previous || edges.next) && (
            <div className="product-section-arrows" aria-label={title + " scrolling controls"}>
              <button type="button" aria-controls={id + "-rail"} aria-label={"Previous " + title}
                disabled={!edges.previous} onClick={() => scroll(-1)}>‹</button>
              <button type="button" aria-controls={id + "-rail"} aria-label={"Next " + title}
                disabled={!edges.next} onClick={() => scroll(1)}>›</button>
            </div>
          )}
        </div>
      </div>
      {hasProducts ? (
        <div ref={railRef} id={id + "-rail"} role="region" aria-label={title + " products"} tabIndex={0} className="catalog-scroll product-section-rail">
          {products.map((product) => <ProductCard key={product.product_id} product={product} variant={product.variant} showStockAction />)}
        </div>
      ) : <p role={loading ? "status" : undefined} className="text-sm text-neutral-600">
        {loading ? "Loading products…" : empty}
      </p>}
      {href && <SeeMoreLink href={href} />}
    </section>
  );
}
