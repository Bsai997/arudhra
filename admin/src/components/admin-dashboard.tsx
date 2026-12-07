"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { consumePendingAdminLogin, normalizeAdminPhone } from "@/lib/admin-auth";
import { matchesCatalogSearch } from "@/lib/catalog-search";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type Banner = {
  banner_id: number;
  image_url: string;
  storage_path: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
};
type Brand = { brand_id: number; brand_name: string };
type Product = {
  product_id: number;
  brand_id: number;
  product_name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};
type Variant = {
  variant_id: number;
  product_id: number;
  sku: string;
  ram_gb: number;
  storage_gb: number;
  color: string;
  price: number;
  mrp_price: number | null;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
};
type Catalog = { brands: Brand[]; products: Product[]; variants: Variant[] };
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
type AccessState = "checking" | "forbidden" | "ready";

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
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function AdminDashboard() {
  const router = useRouter();
  const [access, setAccess] = useState<AccessState>("checking");
  const [catalog, setCatalog] = useState<Catalog>({ brands: [], products: [], variants: [] });
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentUser, setCurrentUser] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [productModal, setProductModal] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const accessCheckStarted = useRef(false);
  const productListRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [catalogResponse, bannerResponse] = await Promise.all([
        fetch("/api/admin/catalog", { cache: "no-store" }),
        fetch("/api/admin/banners", { cache: "no-store" }),
      ]);
      const failedResponse = [catalogResponse, bannerResponse].find((response) => !response.ok);
      if (failedResponse) {
        const result = await failedResponse.json();
        throw new Error(result.error || "Unable to load storefront content.");
      }
      const [catalogData, bannerData] = await Promise.all([
        catalogResponse.json() as Promise<Catalog>,
        bannerResponse.json() as Promise<{ banners: Banner[] }>,
      ]);
      setCatalog(catalogData);
      setBanners(bannerData.banners);
      setNotice("");
    } catch (error) {
      console.error("Unable to load admin content:", error);
      setNotice(error instanceof Error ? error.message : "Unable to load storefront content.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (accessCheckStarted.current) return;
    accessCheckStarted.current = true;

    async function checkAccess() {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error) console.error("Unable to read admin session:", error);
      if (!data.user) {
        router.replace("/login");
        return;
      }

      const pendingLogin = consumePendingAdminLogin();
      if (pendingLogin?.method === "email-phone") {
        let loginError: "identity" | "verify" | null = null;
        const pendingEmail = pendingLogin.email.trim().toLowerCase();
        const pendingPhone = normalizeAdminPhone(pendingLogin.phone);
        if (
          !pendingEmail ||
          !/^\d{10}$/.test(pendingPhone) ||
          (data.user.email ?? "").trim().toLowerCase() !== pendingEmail
        ) {
          loginError = "identity";
        } else {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("email, phone")
            .eq("id", data.user.id)
            .maybeSingle();
          if (profileError) {
            console.error("Unable to verify admin login identity:", profileError);
            loginError = "verify";
          } else if (
            !profile?.email ||
            profile.email.trim().toLowerCase() !== pendingEmail.toLowerCase() ||
            normalizeAdminPhone(profile.phone ?? "") !== pendingPhone
          ) {
            loginError = "identity";
          }
        }

        if (loginError) {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) console.error("Unable to clear rejected admin session:", signOutError);
          router.replace(`/login?loginError=${loginError}`);
          return;
        }
      }

      setCurrentUser(data.user.email ?? "");
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        setAccess("forbidden");
        return;
      }
      if (!response.ok) {
        setNotice("Unable to verify admin access. Refresh and try again.");
        setAccess("forbidden");
        return;
      }
      await loadData();
      setAccess("ready");
    }
    void checkAccess();
  }, [loadData, router]);

  const activeBanners = useMemo(
    () => banners.filter((banner) => banner.is_active),
    [banners],
  );
  const productsWithVariants = useMemo(
    () =>
      catalog.products
        .filter((product) => product.is_active)
        .map((product) => ({
          ...product,
          brandName:
            catalog.brands.find((brand) => brand.brand_id === product.brand_id)?.brand_name ??
            "Mobile",
          variants: catalog.variants
            .filter((variant) => variant.product_id === product.product_id && variant.is_active)
            .sort((first, second) => first.price - second.price),
        }))
        .filter((product) => product.variants.length > 0),
    [catalog],
  );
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

  useEffect(() => {
    if (productListRef.current) productListRef.current.scrollLeft = 0;
  }, [search, visibleProducts.length]);

  useEffect(() => {
    if (activeBanners.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveBannerIndex((index) => (index + 1) % activeBanners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeBanners.length]);

  async function signOut() {
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut();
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
      await loadData();
      setActiveBannerIndex(0);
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
      await loadData();
      setActiveBannerIndex(0);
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
      await loadData();
      setNotice(draft.variantId ? "Product updated." : draft.productId ? "Variant added." : "Mobile added.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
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
            {notice && <p role="alert" className="mt-4 text-sm text-red-600">{notice}</p>}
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

  const activeBanner = activeBanners.length
    ? activeBanners[activeBannerIndex % activeBanners.length]
    : null;

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-stone-950">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2 font-bold tracking-tight">
            <Image src="/promotions/favicon.ico" width={30} height={30} alt="" />
            <span>Arudra Mobiles</span>
          </Link>
          <form onSubmit={submitSearch} role="search" className="hidden min-w-0 max-w-[470px] flex-1 items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 sm:flex">
            <input
              type="search"
              aria-label="Search mobiles"
              placeholder="Search in Arudhra Mobiles"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="text-lg leading-none text-stone-500">×</button>
            )}
            <button type="submit" aria-label="Search" className="text-lg text-stone-500">⌕</button>
          </form>
          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <span className="hidden max-w-44 truncate text-xs text-stone-500 lg:block">{currentUser}</span>
            <button
              type="button"
              onClick={signOut}
              className="rounded-full border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-50"
            >
              Sign out
            </button>
          </div>
        </div>
        <form onSubmit={submitSearch} role="search" className="mx-4 mb-2 flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 sm:hidden">
          <input
            type="search"
            aria-label="Search mobiles"
            placeholder="Search in Arudhra Mobiles"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="text-lg leading-none text-stone-500">×</button>
          )}
          <button type="submit" aria-label="Search" className="text-lg text-stone-500">⌕</button>
        </form>
        <nav aria-label="Shop navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto border-t border-stone-100 px-4 py-3 text-xs text-stone-700 sm:px-8 sm:text-sm">
          <a href="#home" className="whitespace-nowrap hover:text-orange-700">Home</a>
          <a href="#brand-mobiles" className="whitespace-nowrap hover:text-orange-700">All Mobiles</a>
          <a href="#brand-mobiles" className="whitespace-nowrap hover:text-orange-700">Latest Launches</a>
          <a href="#deals" className="whitespace-nowrap hover:text-orange-700">Trending Deals</a>
          <a href="#brand-mobiles" className="whitespace-nowrap hover:text-orange-700">Best Offers</a>
          <a href="#about" className="whitespace-nowrap hover:text-orange-700">About Us</a>
          <a href="#contact" className="whitespace-nowrap hover:text-orange-700">Contact Us</a>
        </nav>
      </header>

      {notice && (
        <div role="status" className="fixed right-4 top-4 z-50 flex max-w-lg items-center justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950 shadow-lg">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss" className="text-lg leading-none">×</button>
        </div>
      )}

      <div id="home" className="mx-auto max-w-7xl space-y-3 px-4 pb-8 pt-3 sm:space-y-4 sm:px-8">
        <section aria-label="Store promotions" className="relative overflow-hidden rounded-[24px] border-[3px] border-[#ffdf00] bg-orange-50">
          {activeBanner ? (
            <div className="relative aspect-[2464/820]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeBanner.image_url} alt={activeBanner.alt_text} className="h-full w-full object-contain" />
            </div>
          ) : (
            <div className="flex aspect-[2464/820] items-center justify-center text-sm text-stone-500">
              {loadingData ? "Loading promotions…" : "No promotions available yet."}
            </div>
          )}
          <div className="absolute right-3 top-3 flex flex-wrap justify-end gap-2">
            {activeBanner && (
              <>
                <button
                  type="button"
                  onClick={() => { setEditingBanner(activeBanner); setBannerModal(true); }}
                  className="rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-orange-800 shadow-md hover:bg-white"
                >
                  Edit banner
                </button>
                <button
                  type="button"
                  onClick={() => void deleteBanner(activeBanner)}
                  className="rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-red-700 shadow-md hover:bg-white"
                >
                  Remove
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => { setEditingBanner(null); setBannerModal(true); }}
              className="rounded-full bg-[#F26921] px-3 py-2 text-xs font-bold text-white shadow-md hover:bg-[#DE5E1C]"
            >
              + Add banner
            </button>
          </div>
          {activeBanners.length > 1 && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
              {activeBanners.map((banner, index) => (
                <button
                  key={banner.banner_id}
                  type="button"
                  aria-label={`Show banner ${index + 1}`}
                  aria-current={index === activeBannerIndex}
                  onClick={() => setActiveBannerIndex(index)}
                  className={`h-2.5 rounded-full transition-all ${index === activeBannerIndex ? "w-7 bg-[#F26921]" : "w-2.5 bg-stone-400/70"}`}
                />
              ))}
            </div>
          )}
        </section>

        <section id="deals" aria-label="Mega offers" className="grid grid-cols-[min(26%,15rem)_minmax(0,1fr)] gap-2 sm:gap-3">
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
        </section>

        <section id="brand-mobiles" className="min-w-0 pt-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                {search ? `Results for “${search}”` : "Explore mobiles"}
              </h2>
              <p className="mt-1 text-xs text-stone-500">
                {visibleProducts.length} {visibleProducts.length === 1 ? "mobile" : "mobiles"}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProduct}
              className="rounded-full bg-[#F26921] px-4 py-2 text-sm font-semibold text-white hover:bg-[#DE5E1C]"
            >
              + Add mobile
            </button>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(76px,min(22%,11rem))_minmax(0,1fr)] gap-2 sm:gap-4">
            <a href="#deals" aria-label="Shop top offers" className="self-start rounded-xl focus-visible:outline-2 focus-visible:outline-orange-700">
              <Image src="/promotions/top-discounts.png" alt="" width={560} height={960} className="h-auto w-full" />
            </a>
            <div className="min-w-0">
              {visibleProducts.length ? (
                <div ref={productListRef} role="region" aria-label="Scrollable mobile products" className="flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3">
                  {visibleProducts.map((product) => {
                    const variant =
                      product.variants.find((item) => item.stock_quantity > 0) ??
                      product.variants[0];
                    return (
                      <article key={product.product_id} className="group relative flex w-40 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm transition-shadow hover:shadow-md sm:w-[29%] sm:min-w-40">
                        <div className="absolute right-2 top-2 z-10 flex gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(product, variant)}
                            className="rounded-full bg-white px-2.5 py-1.5 text-[10px] font-bold text-orange-800 shadow-md"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Add variant to ${product.product_name}`}
                            onClick={() => openNewVariant(product)}
                            className="rounded-full bg-[#F26921] px-2 py-1.5 text-[10px] font-bold text-white shadow-md"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/products/${encodeURIComponent(product.slug)}`)}
                          aria-label={`View ${product.product_name} details`}
                          className="block h-28 overflow-hidden rounded-xl bg-[#FDF1E9] p-2 sm:h-36 lg:h-40"
                        >
                          {variant.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={variant.image_url} alt={product.product_name} className="h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" loading="lazy" />
                          ) : <span className="flex h-full items-center justify-center text-xs text-orange-800">Image not added</span>}
                        </button>
                        <div className="flex grow flex-col pt-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-orange-800">{product.brandName}</p>
                          <h3 className="mt-1 text-sm font-semibold leading-tight sm:text-base">
                            <button type="button" onClick={() => router.push(`/dashboard/products/${encodeURIComponent(product.slug)}`)} className="text-left hover:underline">
                              {product.product_name}
                            </button>
                          </h3>
                          <p className="mt-1 text-xs text-neutral-600">{variant.ram_gb} GB RAM · {variant.storage_gb} GB</p>
                          <div className="mt-auto pt-2">
                            {variant.mrp_price != null && variant.mrp_price > variant.price && <p className="text-xs text-neutral-600 line-through">{money.format(variant.mrp_price)}</p>}
                            <span className="my-0.5 inline-flex rounded-full border border-[#F26921] px-2 py-0.5 text-[10px] font-semibold text-[#F26921]">Arudra&apos;s price</span>
                            <p className="text-lg font-bold leading-tight tabular-nums sm:text-xl">{money.format(variant.price)}</p>
                            {variant.stock_quantity > 0 ? (
                              <p className="mt-1 text-xs text-green-800">In stock</p>
                            ) : <p className="mt-1 text-xs text-stone-600">Out of stock</p>}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-white p-5 text-sm text-stone-600">
                  {loadingData ? "Loading mobiles…" : "No mobiles match your search."}
                </p>
              )}
            </div>
          </div>
        </section>

      </div>

      <footer className="bg-[#201109] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-5 px-4 py-7 sm:px-8">
          <section id="about"><h2 className="font-bold">Arudra Mobiles</h2><p className="mt-1 text-sm text-neutral-300">Mobile phones and accessories</p></section>
          <section id="contact"><h2 className="font-bold">Store location</h2><p className="mt-1 text-sm text-neutral-300">India · 534202</p></section>
        </div>
      </footer>

      {bannerModal && (
        <Modal title={editingBanner ? "Edit promotion" : "Add promotion"} onClose={() => { setBannerModal(false); setEditingBanner(null); }}>
          <form onSubmit={saveBanner} className="space-y-4">
            <label className="block text-sm font-semibold">Banner image {editingBanner ? "(optional)" : <span className="text-red-500">*</span>}
              <input required={!editingBanner} name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={`${fieldClass} file:mr-3 file:rounded-full file:border-0 file:bg-orange-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700`} />
              <span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, WebP, or AVIF · maximum 8 MB</span>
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
