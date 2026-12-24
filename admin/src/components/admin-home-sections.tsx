import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { ReviewVideos } from "./admin-review-videos";
import type { AdminBrand } from "./admin-area-provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function SeeMore({ href }: { href: string }) {
  return <Link className="admin-see-more" href={href}>See More <span aria-hidden="true">→</span></Link>;
}

export function DiscountsPoster() {
  const tile = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const node = tile.current;
    if (!node) return;
    const resize = new ResizeObserver(([entry]) => {
      node.style.setProperty("--poster-width", `${entry.contentRect.height * 894 / 1759}px`);
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, []);
  return <Link ref={tile} href="/dashboard/top-discounts" aria-label="Browse all Arudra Top Discounts" className="admin-discounts-poster">
    <Image src="/promotions/top.png" alt="" fill loading="eager" sizes="200px" className="object-contain" />
  </Link>;
}

export function ProductRail({ label, children, section = false, railRef }: { label: string; children: ReactNode; section?: boolean; railRef?: Ref<HTMLDivElement> }) {
  return <div ref={railRef} role="region" aria-label={label} tabIndex={0} className={`admin-rail${section ? " admin-category-rail" : ""}`}>{children}</div>;
}

export function ProductSection({ title, count, loading, empty, children }: {
  title: string; count: number; loading: boolean; empty: string; children?: ReactNode;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });
  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function measure() {
      if (!element) return;
      const previous = element.scrollLeft > 5;
      const next = element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
      setEdges((old) => old.previous === previous && old.next === next ? old : { previous, next });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); element.removeEventListener("scroll", measure); };
  }, [count]);

  function scroll(direction: number) {
    const element = rail.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * .85, behavior: reduced ? "instant" : "smooth" });
  }

  return <section className="mt-6 min-w-0" aria-label={title}>
    <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {count > 0 && (edges.previous || edges.next) && <div className="admin-rail-arrows">
        <button type="button" aria-label={"Previous " + title} disabled={!edges.previous} onClick={() => scroll(-1)}>‹</button>
        <button type="button" aria-label={"Next " + title} disabled={!edges.next} onClick={() => scroll(1)}>›</button>
      </div>}
    </div>
    {count ? <ProductRail label={title + " products"} section railRef={rail}>{children}</ProductRail>
      : <p className="text-sm text-neutral-600">{loading ? "Loading products…" : empty}</p>}
  </section>;
}

const brandOrder = ["apple", "samsung", "realme", "oneplus", "motorola", "vivo", "xiaomi", "huawei", "tecno", "infinix"];
const circularLogos = new Set(["xiaomi", "tecno", "infinix"]);
const ordered = (name: string) => {
  const index = brandOrder.indexOf(name.trim().toLowerCase());
  return index < 0 ? brandOrder.length : index;
};

export function AdminCommunity({ brands, loading, selected, onBrand }: {
  brands: AdminBrand[]; loading: boolean; selected: string; onBrand: (id: string) => void;
}) {
  const [logos, setLogos] = useState<Record<number, string>>({});
  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await createBrowserSupabaseClient().from("brands").select("brand_id, logo_url");
      if (error) {
        console.error("Unable to load brand logos:", error);
        return;
      }
      if (active && data) setLogos(Object.fromEntries(data.filter((brand) => brand.logo_url)
        .map((brand) => [brand.brand_id, brand.logo_url])));
    }
    void load().catch((error: unknown) => console.error("Unable to load brand logos:", error));
    return () => { active = false; };
  }, []);
  return <>
    <ReviewVideos />
    <section id="brands" className="mt-5 py-3">
      <h2 className="mb-3 text-center text-xl font-semibold tracking-tight sm:text-3xl">Top Brand in ARUDRA Mobiles</h2>
      {loading ? <p className="text-center text-sm text-neutral-600">Loading brands…</p> : !brands.length
        ? <p className="text-center text-sm text-neutral-600">No brands available.</p>
        : <div className="admin-brand-slide-grid">{[...brands].sort((a, b) => ordered(a.brand_name) - ordered(b.brand_name)).map((brand) => {
          const id = String(brand.brand_id);
          return <button key={id} type="button" aria-pressed={selected === id} onClick={() => onBrand(selected === id ? "" : id)}
            className={`flex h-14 min-w-0 items-center justify-center rounded-xl p-1 text-[clamp(.55rem,2.4vw,1rem)] font-bold hover:bg-orange-50 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-orange-700 sm:h-24 sm:p-2 ${selected === id ? "border-orange-500 ring-2 ring-orange-100" : "border-slate-200"}`}>
            {logos[brand.brand_id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logos[brand.brand_id]} alt={brand.brand_name} loading="lazy" className={circularLogos.has(brand.brand_name.trim().toLowerCase()) ? "aspect-square h-full max-w-full rounded-full object-contain" : "max-h-[75%] max-w-full object-contain"} onError={() => setLogos((prev) => ({...prev, [brand.brand_id]: ""}))} />
            ) : brand.brand_name}
          </button>;
        })}</div>}
    </section>
  </>;
}
