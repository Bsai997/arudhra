"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useAdminArea,
  type AdminBanner,
  type AdminCatalog,
  type AdminProduct,
  type AdminVariant,
} from "@/components/admin-area-provider";
import { matchesCatalogSearch } from "@/lib/catalog-search";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

import { AdminHeader } from "./admin-header";
import { AdminHero } from "./admin-hero";
import { PrizeWheel } from "./prize-wheel";
import { AdminFooter } from "./admin-footer";
import { AdminCommunity, DiscountsPoster, ProductRail, ProductSection, SeeMore } from "./admin-home-sections";
import { AdminProductCard, defaultVariant, discountRate, money, type ManagedProduct } from "./admin-product-card";
import "./admin-home.css";

type Banner = AdminBanner;
type Product = AdminProduct;
type Variant = AdminVariant;
type Catalog = AdminCatalog;
type ProductDraft = {
  productId?: number;
  variantId?: number;
  brandId: string;
  productName: string;
  slug: string;
  description: string;
  sku: string;
  ramGb: string;
  storageGb: string;
  color: string;
  price: string;
  mrpPrice: string;
  stockQuantity: string;
};
type LoadDataOptions = { refreshCatalog?: boolean; refreshBanners?: boolean };

const emptyDraft: ProductDraft = {
  brandId: "",
  productName: "",
  slug: "",
  description: "",
  sku: "",
  ramGb: "",
  storageGb: "",
  color: "",
  price: "",
  mrpPrice: "",
  stockQuantity: "0",
};
const fieldClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";
function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function useDiscountScrollHint(hasProducts: boolean) {
  const railRef = useRef<HTMLDivElement>(null);
  const hintUsed = useRef(false);

  useEffect(() => {
    const element = railRef.current;
    if (!element || !hasProducts || hintUsed.current) return;
    const rail = element;

    const canAnimate = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)");
    let initialOffset = 0;
    let inView = false;
    let frame: number | undefined;

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      rail.classList.remove("catalog-scroll-hint");
    }

    function cancelForInteraction() {
      hintUsed.current = true;
      stop();
    }

    function startIfReady() {
      if (hintUsed.current || !inView || !canAnimate.matches) return;
      const start = rail.scrollLeft;
      const distance = Math.min(84, rail.scrollWidth - rail.clientWidth - start);
      if (distance < 1) return;
      // The first snap point can sit a few pixels into the rail padding.
      const leadingPadding = Number.parseFloat(getComputedStyle(rail).paddingInlineStart);
      if (Math.abs(start) > leadingPadding + 1) {
        hintUsed.current = true;
        return;
      }

      hintUsed.current = true;
      initialOffset = start;
      rail.classList.add("catalog-scroll-hint");
      let startedAt: number | undefined;

      function tick(now: number) {
        startedAt ??= now;
        const progress = Math.min((now - startedAt) / 1250, 1);
        // Ease out and back in one continuous movement.
        const offset = distance * Math.sin(Math.PI * progress) ** 2;
        rail.scrollTo({ left: start + offset, behavior: "instant" });
        if (progress < 1) frame = requestAnimationFrame(tick);
        else stop();
      }

      frame = requestAnimationFrame(tick);
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      startIfReady();
    }, { threshold: 0.15 });
    const size = new ResizeObserver(startIfReady);
    const updatePreference = () => {
      if (!canAnimate.matches) {
        if (frame !== undefined) rail.scrollTo({ left: initialOffset, behavior: "instant" });
        stop();
      } else startIfReady();
    };
    const interactionEvents = ["pointerdown", "keydown", "focusin"] as const;
    const cancelForHorizontalWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey) {
        cancelForInteraction();
      }
    };

    visibility.observe(rail);
    size.observe(rail);
    canAnimate.addEventListener("change", updatePreference);
    rail.addEventListener("wheel", cancelForHorizontalWheel, { passive: true });
    interactionEvents.forEach((event) => rail.addEventListener(event, cancelForInteraction, { passive: true }));

    return () => {
      stop();
      visibility.disconnect();
      size.disconnect();
      canAnimate.removeEventListener("change", updatePreference);
      rail.removeEventListener("wheel", cancelForHorizontalWheel);
      interactionEvents.forEach((event) => rail.removeEventListener(event, cancelForInteraction));
    };
  }, [hasProducts]);

  return railRef;
}

export function AdminDashboard({ mode = "home" }: { mode?: "home" | "catalog" | "discounts" }) {
  const params = useSearchParams();
  const router = useRouter();
  const { access, accessNotice, currentUser, loadCatalog, loadBanners } = useAdminArea();
  const [catalog, setCatalog] = useState<Catalog>({ brands: [], products: [], variants: [] });
  const [banners, setBanners] = useState<Banner[]>([]);
  const [notice, setNotice] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [productModal, setProductModal] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);

  const loadData = useCallback(async (options: LoadDataOptions = {}) => {
    setLoadingData(true);
    try {
      const [catalogData, bannerData] = await Promise.all([
        loadCatalog(options.refreshCatalog),
        mode === "home" ? loadBanners(options.refreshBanners) : Promise.resolve([]),
      ]);
      setCatalog(catalogData);
      setBanners(bannerData);
      setNotice("");
    } catch (error) {
      console.error("Unable to load admin content:", error);
      setNotice(error instanceof Error ? error.message : "Unable to load storefront content.");
    } finally {
      setLoadingData(false);
    }
  }, [loadBanners, loadCatalog, mode]);

  useEffect(() => {
    if (access !== "ready") return;
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [access, loadData]);

  const activeBanners = useMemo(
    () => banners.filter((banner) => banner.is_active),
    [banners],
  );
  const productsWithVariants = useMemo(() => {
    const brandNames = new Map(catalog.brands.map((brand) => [brand.brand_id, brand.brand_name]));
    const variantsByProduct = new Map<number, Variant[]>();
    for (const variant of catalog.variants) {
      if (mode !== "catalog" && variant.is_active === false) continue;
      const variants = variantsByProduct.get(variant.product_id) ?? [];
      variants.push(variant);
      variantsByProduct.set(variant.product_id, variants);
    }

    return catalog.products.flatMap((product) => {
      if (mode !== "catalog" && product.is_active === false) return [];
      const variants = variantsByProduct.get(product.product_id) ?? [];
      if (mode !== "catalog" && !variants.length) return [];
      variants.sort((first, second) => first.price - second.price);
      return [{
        ...product,
        brandName: brandNames.get(product.brand_id) ?? "Mobile",
        variants,
      }];
    });
  }, [catalog, mode]);
  const visibleProducts = useMemo(() => {
    return productsWithVariants.filter((product) =>
      matchesCatalogSearch(
        [
          product.brandName,
          product.product_name,
          product.slug,
          ...product.variants.flatMap((variant) => [
            variant.sku,
            variant.color,
            `${variant.ram_gb} GB RAM`,
            `${variant.storage_gb} GB`,
          ]),
        ],
        search,
      ),
    );
  }, [productsWithVariants, search]);
  const featuredProduct =
    productsWithVariants.find((product) => /iphone 18 pro/i.test(product.product_name)) ??
    productsWithVariants.find((product) => product.variants.some((variant) => variant.stock_quantity > 0)) ??
    productsWithVariants[0];

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("brand-mobiles")?.scrollIntoView({ behavior: "smooth" });
  }

  async function signOut() {
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setNotice(error.message);
    else {
      window.location.replace(new URL("/login", window.location.origin).toString());
    }
  }

  const openNewProduct = useCallback(() => {
    setDraft({ ...emptyDraft, brandId: String(catalog.brands[0]?.brand_id ?? "") });
    setProductModal(true);
  }, [catalog.brands]);

  const openNewVariant = useCallback((product: Product) => {
    setDraft({
      ...emptyDraft,
      productId: product.product_id,
      brandId: String(product.brand_id),
      productName: product.product_name,
      slug: product.slug,
      description: product.description ?? "",
    });
    setProductModal(true);
  }, []);

  const openEdit = useCallback((product: Product, variant: Variant) => {
    setDraft({
      productId: product.product_id,
      variantId: variant.variant_id,
      brandId: String(product.brand_id),
      productName: product.product_name,
      slug: product.slug,
      description: product.description ?? "",
      sku: variant.sku,
      ramGb: String(variant.ram_gb),
      storageGb: String(variant.storage_gb),
      color: variant.color,
      price: String(variant.price),
      mrpPrice: String(variant.mrp_price ?? variant.price),
      stockQuantity: String(variant.stock_quantity),
    });
    setProductModal(true);
  }, []);

  const deleteBanner = useCallback(async (banner: Banner) => {
    if (!window.confirm("Remove this banner from the storefront?")) return;
    setNotice("");
    try {
      const response = await fetch(`/api/admin/banners/${banner.banner_id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to remove banner.");
      await loadData({ refreshBanners: true });
      setNotice("Banner removed.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to remove banner.");
    }
  }, [loadData]);

  async function saveBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("image");
    if (!editingBanner && (!(file instanceof File) || file.size === 0)) {
      setNotice("Choose a banner image to upload.");
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const response = editingBanner
        ? await fetch(`/api/admin/banners/${editingBanner.banner_id}`, { method: "PATCH", body: form })
        : await fetch("/api/admin/banners", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save banner.");
      setBannerModal(false);
      setEditingBanner(null);
      await loadData({ refreshBanners: true });
      setNotice(editingBanner ? "Banner updated." : "Banner added to the storefront.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save banner.");
    } finally {
      setSaving(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const image = form.get("image");
    const productData = {
      ...(draft.productId ? { productId: draft.productId } : {}),
      ...(draft.variantId ? { variantId: draft.variantId } : {}),
      brandId: Number(draft.brandId),
      productName: draft.productName.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim(),
      sku: draft.sku.trim(),
      ramGb: Number(draft.ramGb),
      storageGb: Number(draft.storageGb),
      color: draft.color.trim(),
      price: Number(draft.price),
      mrpPrice: Number(draft.mrpPrice || draft.price),
      stockQuantity: Number(draft.stockQuantity),
    };
    const payload = new FormData();
    payload.append("data", JSON.stringify(productData));
    if (image instanceof File && image.size > 0) payload.append("image", image);

    try {
      const response = await fetch("/api/admin/catalog", { method: "POST", body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save product.");
      setProductModal(false);
      await loadData({ refreshCatalog: true });
      setNotice(draft.variantId ? "Product updated." : draft.productId ? "Variant added." : "Mobile added.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  const selectedBrand = params.get("brand") ?? "";
  const [ram, setRam] = useState("");
  const [storage, setStorage] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [stock, setStock] = useState(false);
  const [sort, setSort] = useState("");

  const eligible = productsWithVariants.flatMap((product) => {
    const variants = product.variants.filter((variant) => variant.is_active !== false && discountRate(variant) > 0)
      .sort((a, b) => discountRate(b) - discountRate(a));
    return product.is_active !== false && variants.length ? [{ product, variant: variants[0] }] : [];
  }).sort((a, b) => discountRate(b.variant) - discountRate(a.variant));

  const discountRail = useDiscountScrollHint(mode === "home" && eligible.length > 0);
  const source = mode === "discounts" ? eligible.map(({ product }) => product) : visibleProducts;
  const matching = source.flatMap((product) => {
    if (selectedBrand && String(product.brand_id) !== selectedBrand) return [];
    if (mode === "discounts" && !matchesCatalogSearch([product.brandName, product.product_name, product.slug], search)) return [];
    const variants = product.variants.filter((variant) => (!ram || String(variant.ram_gb) === ram)
      && (!storage || String(variant.storage_gb) === storage)
      && (!minPrice || variant.price >= Number(minPrice)) && (!maxPrice || variant.price <= Number(maxPrice))
      && (!stock || (variant.is_active && variant.stock_quantity > 0))
      && (mode !== "discounts" || (variant.is_active && discountRate(variant) > 0)));
    if (!variants.length && (product.variants.length || ram || storage || minPrice || maxPrice || stock)) return [];
    const variant = sort === "discount" || mode === "discounts"
      ? [...variants].sort((a, b) => discountRate(b) - discountRate(a))[0]
      : defaultVariant({ ...product, variants });
    return [{ product, variant }];
  });
  if (sort === "low") matching.sort((a, b) => (a.variant?.price ?? Infinity) - (b.variant?.price ?? Infinity));
  if (sort === "high") matching.sort((a, b) => (b.variant?.price ?? -Infinity) - (a.variant?.price ?? -Infinity));
  if (sort === "discount") matching.sort((a, b) => (b.variant ? discountRate(b.variant) : 0) - (a.variant ? discountRate(a.variant) : 0));

  const productCard = (product: ManagedProduct, variant = defaultVariant(product)) =>
    <AdminProductCard key={product.product_id} product={product} variant={variant} onEdit={openEdit} onAddVariant={openNewVariant} />;
  const mobileSections = [
    { title: "iPhones", products: productsWithVariants.filter((p) => p.brandName.trim().toLowerCase() === "apple"
      && (/\biphone\b/i.test(p.product_name) || /(^|-)iphone(-|$)/i.test(p.slug))), empty: "No iPhones are available right now." },
    { title: "International Products", products: [], empty: "No international products are listed yet." },
    { title: "Samsung", products: productsWithVariants.filter((p) => p.brandName.trim().toLowerCase() === "samsung"), empty: "No Samsung phones are available right now." },
    { title: "Second Hand Phones", products: [], empty: "No second-hand phones are listed yet." },
    { title: "Xiaomi", products: productsWithVariants.filter((p) => p.brandName.trim().toLowerCase() === "xiaomi"), empty: "No Xiaomi phones are available right now." },
    { title: "Nothing", products: productsWithVariants.filter((p) => p.brandName.trim().toLowerCase() === "nothing"), empty: "No Nothing phones are available right now." },
  ];

  function setBrand(id: string, scroll = false) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("brand", id);
    else url.searchParams.delete("brand");
    window.history.replaceState(null, "", url);
    if (scroll) document.getElementById("brand-mobiles")?.scrollIntoView();
  }

  if (access !== "ready") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5">
        {access === "checking" ? (
          <p role="status" className="text-sm font-medium text-slate-600">Checking admin access…</p>
        ) : (
          <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Admin access</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">Account not authorized</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              This Google account does not have admin access.
            </p>
            {(accessNotice || notice) && <p role="alert" className="mt-4 text-sm text-red-600">{accessNotice || notice}</p>}
            <button
              type="button"
              onClick={signOut}
              className="mt-6 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold"
            >
              Return to admin login
            </button>
          </section>
        )}
      </main>
    );
  }

  return (
    <main className="admin-mirror min-h-screen text-stone-950">
      <AdminHeader search={search} onSearch={submitSearch} onSearchChange={setSearch} email={currentUser} onSignOut={signOut} detail={mode !== "home"} />

      {notice && (
        <div role="status" className="fixed right-4 top-4 z-50 flex max-w-lg items-center justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950 shadow-lg">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss" className="text-lg leading-none">×</button>
        </div>
      )}

      <div id="home" className="mx-auto max-w-7xl space-y-3 px-4 pb-8 pt-3 sm:space-y-4 sm:px-8">
        {mode === "home" && <>
          <AdminHero key={activeBanners.map((banner) => banner.banner_id).join(",")} banners={activeBanners} loading={loadingData} controls={(banner) => <>
            {banner && <>
              <button type="button" className="bg-white text-orange-800 shadow" onClick={() => { setEditingBanner(banner); setBannerModal(true); }}>Edit banner</button>
              <button type="button" className="bg-white text-red-700 shadow" onClick={() => void deleteBanner(banner)}>Remove</button>
            </>}
            <button type="button" className="bg-[#F26921] text-white shadow" onClick={() => { setEditingBanner(null); setBannerModal(true); }}>+ Add banner</button>
          </>} />
          <section id="top-discounts" className="mt-6 min-w-0" aria-labelledby="admin-discounts-title">
            <h2 id="admin-discounts-title" className="mb-3 text-xl font-bold tracking-tight">ARUDRA Top Discounts</h2>
            <div className="admin-discounts-rows">
              <ProductRail railRef={discountRail} label="Discounted mobiles row 1"><DiscountsPoster />
                {eligible.filter((_, index) => index % 2 === 1).map(({ product, variant }) => productCard(product, variant))}
              </ProductRail>
              {eligible.length > 0 && <ProductRail label="Discounted mobiles row 2">
                {eligible.filter((_, index) => index % 2 === 0).map(({ product, variant }) => productCard(product, variant))}
              </ProductRail>}
            </div>
            {!eligible.length && <p className="text-sm text-neutral-600">{loadingData ? "Loading offers…" : "No discounted mobiles right now."}</p>}
            <SeeMore href="/dashboard/top-discounts" />
          </section>
          <PrizeWheel />
          {mobileSections.map(({ title, products, empty }) => <ProductSection key={title} title={title} count={products.length} loading={loadingData} empty={empty}>
            {products.map((product) => productCard(product))}
          </ProductSection>)}
        </>}
        <section id="brand-mobiles" className="mt-6 min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            {mode === "home"
              ? <h2 className="text-xl font-bold tracking-tight">All Mobiles</h2>
              : <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{mode === "discounts" ? "ARUDRA Top Discounts" : "All Mobiles"}</h1>}
            <button type="button" className="admin-primary" onClick={openNewProduct}>+ Add Mobile</button>
          </div>
          <details className="admin-filter-panel">
            <summary>Filters</summary>
            <div className="admin-filter-grid">
              <label>Brand<select value={selectedBrand} onChange={(e) => setBrand(e.target.value)}><option value="">All brands</option>{catalog.brands.map((brand) => <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>)}</select></label>
              <label>RAM<select value={ram} onChange={(e) => setRam(e.target.value)}><option value="">Any RAM</option>{[...new Set(catalog.variants.map((v) => v.ram_gb))].sort((a,b) => a-b).map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
              <label>Storage<select value={storage} onChange={(e) => setStorage(e.target.value)}><option value="">Any storage</option>{[...new Set(catalog.variants.map((v) => v.storage_gb))].sort((a,b) => a-b).map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
              <label>Minimum price<input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} /></label>
              <label>Maximum price<input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} /></label>
              <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="">Default</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="discount">Highest discount</option></select></label>
              <label><input type="checkbox" checked={stock} onChange={(e) => setStock(e.target.checked)} /> In stock only</label>
              <button type="button" className="admin-outline" onClick={() => { setBrand(""); setRam(""); setStorage(""); setMinPrice(""); setMaxPrice(""); setStock(false); setSort(""); }}>Clear all</button>
            </div>
          </details>
          <p role="status" className="mb-3 text-sm text-neutral-600">{loadingData ? "Loading mobiles…" : `${matching.length} matching ${matching.length === 1 ? "mobile" : "mobiles"}`}</p>
          {matching.length ? mode === "home" ? (
            <div className="admin-discounts-rows">
              {[0, 1].map((row) => <ProductRail key={row} label={`Mobiles row ${row + 1}`}>
                {matching.filter((_, index) => index % 2 === row).map(({ product, variant }) => productCard(product, variant))}
              </ProductRail>)}
            </div>
          ) : <div className="admin-card-grid">{matching.map(({ product, variant }) => productCard(product, variant))}</div>
            : !loadingData && <p className="text-sm text-neutral-600">No mobiles match your filters.</p>}
          {mode === "home" && <SeeMore href={selectedBrand ? "/dashboard/all-mobiles?brand=" + encodeURIComponent(selectedBrand) : "/dashboard/all-mobiles"} />}
        </section>
        {mode === "home" && <>
          <ProductSection title="Special Gadgets" count={0} loading={loadingData} empty="No gadgets or accessories are listed yet." />
          <AdminCommunity brands={catalog.brands} loading={loadingData} selected={selectedBrand} onBrand={(id) => setBrand(id, true)} />
          <details id="deals" className="mt-6 rounded-xl border border-orange-200 p-3">
            <summary className="cursor-pointer font-semibold text-orange-900">Manage Mega Offers</summary>
            <div className="mt-3">
              <div aria-label="Mega offers" className="grid grid-cols-[min(26%,15rem)_minmax(0,1fr)] gap-2 sm:gap-3">
            <Image
              src="/promotions/accessories-bundle.png"
              alt="Arudra Mega Offers"
              width={654}
              height={644}
              className="h-auto w-full self-center"
            />
            <div className="flex min-h-36 flex-col overflow-hidden rounded-2xl border-2 border-[#ffdd00] bg-orange-50/40 sm:flex-row">
              {featuredProduct ? (
                <article className="relative flex min-w-0 flex-1 flex-row-reverse items-center gap-2 p-2.5 sm:gap-4 sm:p-4">
                  <button
                    type="button"
                    onClick={() => openEdit(featuredProduct, featuredProduct.variants[0])}
                    className="absolute right-2 top-2 z-10 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-orange-800 shadow"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(`/dashboard/products/${encodeURIComponent(featuredProduct.slug)}`)}
                    aria-label={`View ${featuredProduct.product_name} details`}
                    className="block h-28 w-[42%] shrink-0 sm:h-40 lg:h-48"
                  >
                    {featuredProduct.variants[0].image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={featuredProduct.variants[0].image_url} alt={featuredProduct.product_name} className="h-full w-full object-contain" />
                    ) : <span className="flex h-full items-center justify-center text-xs text-stone-500">Image not added</span>}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-stone-600">{featuredProduct.brandName}</p>
                    <h2 className="mt-1 font-bold">
                      <button type="button" onClick={() => router.push(`/dashboard/products/${encodeURIComponent(featuredProduct.slug)}`)} className="text-left hover:underline">
                        {featuredProduct.product_name}
                      </button>
                    </h2>
                    <p className="mt-1 text-xs text-stone-600">
                      {featuredProduct.variants[0].color} · {featuredProduct.variants[0].ram_gb} GB RAM · {featuredProduct.variants[0].storage_gb} GB
                    </p>
                    <span className="my-1 inline-flex rounded-full border border-[#F26921] px-2 py-0.5 text-[10px] font-semibold text-[#F26921]">Arudra&apos;s price</span>
                    <p className="text-lg font-bold tabular-nums sm:text-2xl">{money.format(featuredProduct.variants[0].price)}</p>
                    <button
                      type="button"
                      onClick={() => openEdit(featuredProduct, featuredProduct.variants[0])}
                      className="mt-1 rounded-full bg-[#F26921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DE5E1C]"
                    >
                      Edit offer mobile
                    </button>
                  </div>
                </article>
              ) : (
                <p className="m-auto p-4 text-sm text-stone-600">{loadingData ? "Loading featured offers…" : "Add a mobile to feature it here."}</p>
              )}
              <div className="flex items-center justify-center gap-3 bg-[#ff681f] px-2 py-2 sm:w-[30%] sm:shrink-0 sm:flex-col sm:gap-0 sm:rounded-l-[24%] sm:px-4">
                <Image src="/promotions/meta-glasses.png" alt="Meta Glasses" width={388} height={134} className="h-auto w-[32%] max-w-36 sm:w-[80%]" />
                <Image src="/promotions/speaker.png" alt="Portable speaker" width={415} height={415} className="-my-4 h-auto w-[37%] max-w-44 sm:w-full" />
                <Image src="/promotions/adapter.png" alt="Wall charger" width={224} height={224} className="h-auto w-[19%] max-w-20 sm:w-[52%]" />
              </div>
            </div>
          </div>
            </div>
          </details>
        </>}
      </div>

      <AdminFooter brands={catalog.brands} />

      {bannerModal && (
        <Modal title={editingBanner ? "Edit promotion" : "Add promotion"} onClose={() => { setBannerModal(false); setEditingBanner(null); }}>
          <form onSubmit={saveBanner} className="space-y-4">
            <label className="block text-sm font-semibold">Banner image {editingBanner ? "(optional)" : <span className="text-red-500">*</span>}
              <input required={!editingBanner} name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={`${fieldClass} file:mr-3 file:rounded-full file:border-0 file:bg-orange-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700`} />
              <span className="mt-1 block text-xs font-normal text-slate-500">Use a 2:1 image for the best fit · JPG, PNG, WebP, or AVIF · maximum 8 MB</span>
            </label>
            <label className="block text-sm font-semibold">Image description
              <input name="altText" maxLength={200} defaultValue={editingBanner?.alt_text ?? ""} placeholder="Describe this promotion" className={fieldClass} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setBannerModal(false); setEditingBanner(null); }} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
              <button disabled={saving} className="rounded-full bg-[#F26921] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving…" : editingBanner ? "Save changes" : "Upload promotion"}</button>
            </div>
          </form>
        </Modal>
      )}

      {productModal && (
        <Modal title={draft.variantId ? "Edit mobile" : draft.productId ? "Add mobile variant" : "Add mobile"} onClose={() => setProductModal(false)}>
          <form onSubmit={saveProduct} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Brand
                <select required value={draft.brandId} onChange={(event) => setDraft({ ...draft, brandId: event.target.value })} className={fieldClass}>
                  <option value="" disabled>Select brand</option>
                  {catalog.brands.map((brand) => <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold">Product name
                <input required value={draft.productName} onChange={(event) => setDraft({ ...draft, productName: event.target.value, slug: draft.productId ? draft.slug : slugify(event.target.value) })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">Product slug
                <input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: slugify(event.target.value) })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">SKU
                <input required value={draft.sku} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">RAM (GB)
                <input required type="number" min="1" step="1" value={draft.ramGb} onChange={(event) => setDraft({ ...draft, ramGb: event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">Storage (GB)
                <input required type="number" min="1" step="1" value={draft.storageGb} onChange={(event) => setDraft({ ...draft, storageGb: event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">Color
                <input required value={draft.color} onChange={(event) => setDraft({ ...draft, color: event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">Selling price (₹)
                <input required type="number" min="0" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value, mrpPrice: draft.mrpPrice || event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">MRP (₹)
                <input required type="number" min="0" step="0.01" value={draft.mrpPrice} onChange={(event) => setDraft({ ...draft, mrpPrice: event.target.value })} className={fieldClass} />
              </label>
              <label className="text-sm font-semibold">Stock quantity
                <input required type="number" min="0" step="1" value={draft.stockQuantity} onChange={(event) => setDraft({ ...draft, stockQuantity: event.target.value })} className={fieldClass} />
              </label>
            </div>
            <label className="block text-sm font-semibold">Product description
              <textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className={fieldClass} />
            </label>
            <label className="block text-sm font-semibold">Product image
              <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={`${fieldClass} file:mr-3 file:rounded-full file:border-0 file:bg-orange-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700`} />
              <span className="mt-1 block text-xs font-normal text-slate-500">Optional when editing · maximum 8 MB</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProductModal(false)} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
              <button disabled={saving || catalog.brands.length === 0} className="rounded-full bg-[#F26921] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving…" : "Save mobile"}</button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" aria-label={title} className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-full p-2 text-xl leading-none text-slate-500 hover:bg-slate-100">×</button>
        </div>
        {children}
      </section>
    </div>
  );
}
