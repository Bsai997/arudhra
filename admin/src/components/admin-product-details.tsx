"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { matchesCatalogSearch } from "@/lib/catalog-search";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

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
type CatalogProduct = Product & { brandName: string; variants: Variant[] };
type ProductForm = {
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

const fieldClass =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

async function getCatalog() {
  const response = await fetch("/api/admin/catalog", { cache: "no-store" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Unable to load the catalog.");
  return result as Catalog;
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function EditForm({
  brands,
  form,
  saving,
  onChange,
  onSubmit,
  onCancel,
}: {
  brands: Brand[];
  form: ProductForm;
  saving: boolean;
  onChange: (field: keyof ProductForm, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  return (
    <section className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold">Edit product details</h2>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Brand
            <select required value={form.brandId} onChange={(event) => onChange("brandId", event.target.value)} className={fieldClass}>
              {brands.map((brand) => (
                <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">Product name
            <input required value={form.productName} onChange={(event) => onChange("productName", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">Product slug
            <input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => onChange("slug", event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">SKU
            <input required value={form.sku} onChange={(event) => onChange("sku", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">RAM (GB)
            <input required min="1" step="1" type="number" value={form.ramGb} onChange={(event) => onChange("ramGb", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">Storage (GB)
            <input required min="1" step="1" type="number" value={form.storageGb} onChange={(event) => onChange("storageGb", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">Color
            <input required value={form.color} onChange={(event) => onChange("color", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">Selling price (₹)
            <input required min="0" step="0.01" type="number" value={form.price} onChange={(event) => onChange("price", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">MRP (₹)
            <input required min="0" step="0.01" type="number" value={form.mrpPrice} onChange={(event) => onChange("mrpPrice", event.target.value)} className={fieldClass} />
          </label>
          <label className="text-sm font-semibold">Stock quantity
            <input required min="0" step="1" type="number" value={form.stockQuantity} onChange={(event) => onChange("stockQuantity", event.target.value)} className={fieldClass} />
          </label>
        </div>
        <label className="block text-sm font-semibold">Product description
          <textarea rows={3} value={form.description} onChange={(event) => onChange("description", event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">Product image
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={`${fieldClass} file:mr-3 file:rounded-full file:border-0 file:bg-orange-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700`} />
          <span className="mt-1 block text-xs font-normal text-stone-500">Optional when editing · JPG, PNG, WebP, or AVIF · maximum 8 MB</span>
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold">Cancel</button>
          <button disabled={saving} className="rounded-full bg-[#F26921] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function AdminProductDetails() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const router = useRouter();
  const [access, setAccess] = useState<"checking" | "ready" | "forbidden">("checking");
  const [catalog, setCatalog] = useState<Catalog>({ brands: [], products: [], variants: [] });
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [editingVariantId, setEditingVariantId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm | null>(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setNotice("");
      try {
        const sessionResponse = await fetch("/api/admin/session", { cache: "no-store" });
        if (sessionResponse.status === 401) {
          router.replace("/login");
          return;
        }
        if (sessionResponse.status === 403) {
          setAccess("forbidden");
          return;
        }
        if (!sessionResponse.ok) throw new Error("Unable to verify admin access.");

        const loadedCatalog = await getCatalog();
        if (!active) return;
        setCatalog(loadedCatalog);
        const current = loadedCatalog.products.find((product) => product.slug === slug);
        const activeVariants = loadedCatalog.variants
          .filter((variant) => variant.product_id === current?.product_id && variant.is_active)
          .sort((first, second) => first.price - second.price);
        const requestedEditId = Number(new URLSearchParams(window.location.search).get("edit"));
        const requestedVariant = activeVariants.find((variant) => variant.variant_id === requestedEditId);
        setSelectedVariantId(requestedVariant?.variant_id ?? activeVariants[0]?.variant_id ?? null);
        if (requestedVariant && current) {
          setEditingVariantId(requestedVariant.variant_id);
          setForm({
            brandId: String(current.brand_id),
            productName: current.product_name,
            slug: current.slug,
            description: current.description ?? "",
            sku: requestedVariant.sku,
            ramGb: String(requestedVariant.ram_gb),
            storageGb: String(requestedVariant.storage_gb),
            color: requestedVariant.color,
            price: String(requestedVariant.price),
            mrpPrice: String(requestedVariant.mrp_price ?? requestedVariant.price),
            stockQuantity: String(requestedVariant.stock_quantity),
          });
        } else {
          setEditingVariantId(null);
          setForm(null);
        }
        setAccess("ready");
      } catch (error) {
        if (!active) return;
        console.error("Unable to load admin product details:", error);
        setNotice(getErrorMessage(error, "Unable to load product details."));
        setAccess("ready");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [router, slug]);

  const products = useMemo(
    () => catalog.products
      .filter((product) => product.is_active)
      .map((product) => ({
        ...product,
        brandName: catalog.brands.find((brand) => brand.brand_id === product.brand_id)?.brand_name ?? "Mobile",
        variants: catalog.variants
          .filter((variant) => variant.product_id === product.product_id && variant.is_active)
          .sort((first, second) => first.price - second.price),
      }))
      .filter((product) => product.variants.length > 0),
    [catalog],
  );
  const product = products.find((item) => item.slug === slug);
  const selectedVariant = product?.variants.find((variant) => variant.variant_id === selectedVariantId) ?? product?.variants[0];
  const configurations = product
    ? Array.from(new Map(product.variants.map((variant) => [`${variant.ram_gb}-${variant.storage_gb}`, variant])).values())
    : [];
  const colors = product && selectedVariant
    ? product.variants.filter((variant) => variant.ram_gb === selectedVariant.ram_gb && variant.storage_gb === selectedVariant.storage_gb)
    : [];
  const relatedProducts = products
    .filter((item) => item.product_id !== product?.product_id)
    .filter((item) => matchesCatalogSearch(
      [
        item.brandName,
        item.product_name,
        item.slug,
        ...item.variants.flatMap((variant) => [
          variant.sku,
          variant.color,
          `${variant.ram_gb} GB RAM`,
          `${variant.storage_gb} GB`,
        ]),
      ],
      search,
    ));

  function beginEdit(item: CatalogProduct, variant: Variant) {
    setSelectedVariantId(variant.variant_id);
    setEditingVariantId(variant.variant_id);
    setForm({
      brandId: String(item.brand_id),
      productName: item.product_name,
      slug: item.slug,
      description: item.description ?? "",
      sku: variant.sku,
      ramGb: String(variant.ram_gb),
      storageGb: String(variant.storage_gb),
      color: variant.color,
      price: String(variant.price),
      mrpPrice: String(variant.mrp_price ?? variant.price),
      stockQuantity: String(variant.stock_quantity),
    });
    document.getElementById("edit-product")?.scrollIntoView({ behavior: "smooth" });
  }

  function changeForm(field: keyof ProductForm, value: string) {
    setForm((current) => current ? { ...current, [field]: value } : current);
  }

  function cancelEdit() {
    setForm(null);
    setEditingVariantId(null);
    if (product) router.replace(`/dashboard/products/${encodeURIComponent(product.slug)}`);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !selectedVariant || !form) return;
    setSaving(true);
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const image = formData.get("image");
    const payload = new FormData();
    payload.append("data", JSON.stringify({
      productId: product.product_id,
      variantId: editingVariantId,
      brandId: Number(form.brandId),
      productName: form.productName.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      sku: form.sku.trim(),
      ramGb: Number(form.ramGb),
      storageGb: Number(form.storageGb),
      color: form.color.trim(),
      price: Number(form.price),
      mrpPrice: Number(form.mrpPrice),
      stockQuantity: Number(form.stockQuantity),
    }));
    if (image instanceof File && image.size > 0) payload.append("image", image);

    try {
      const response = await fetch("/api/admin/catalog", { method: "POST", body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save product.");
      const updatedCatalog = await getCatalog();
      setCatalog(updatedCatalog);
      setSelectedVariantId(result.variantId ?? selectedVariant.variant_id);
      setForm(null);
      setEditingVariantId(null);
      const nextSlug = form.slug.trim();
      router.replace(`/dashboard/products/${encodeURIComponent(nextSlug)}`);
      setNotice("Product updated.");
    } catch (error) {
      console.error("Unable to update admin product:", error);
      setNotice(getErrorMessage(error, "Unable to update product."));
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setNotice(error.message);
      return;
    }
    window.location.replace(new URL("/login", window.location.origin).toString());
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("similar-searches")?.scrollIntoView({ behavior: "smooth" });
  }

  if (access === "checking" || loading) {
    return <main className="flex min-h-screen items-center justify-center bg-[#fcfaf7] text-sm text-stone-600">Loading product…</main>;
  }

  if (access === "forbidden") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fcfaf7] p-5">
        <section className="max-w-md rounded-3xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold">Admin access required</h1>
          <p className="mt-3 text-sm text-stone-600">This account is not authorized to manage products.</p>
          <button type="button" onClick={signOut} className="mt-5 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold">Return to admin login</button>
        </section>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] p-6 text-center">
        <p role="alert" className="text-sm text-red-700">{notice || "Product not found."}</p>
        <Link href="/dashboard" className="mt-5 inline-block rounded-full bg-[#F26921] px-5 py-2.5 text-sm font-semibold text-white">Back to dashboard</Link>
      </main>
    );
  }

  const savings = selectedVariant?.mrp_price && selectedVariant.mrp_price > selectedVariant.price
    ? selectedVariant.mrp_price - selectedVariant.price
    : 0;
  const discount = savings && selectedVariant?.mrp_price
    ? Math.round((savings / selectedVariant.mrp_price) * 100)
    : 0;

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-stone-950">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2 font-bold tracking-tight">
            <Image src="/promotions/favicon.ico" width={30} height={30} alt="" />
            <span>Arudra Mobiles</span>
          </Link>
          <form onSubmit={submitSearch} role="search" className="hidden min-w-0 max-w-[470px] flex-1 items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 sm:flex">
            <input type="search" aria-label="Search similar mobiles" placeholder="Search mobiles" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400" />
            {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="text-lg leading-none text-stone-500">×</button>}
            <button type="submit" aria-label="Search" className="text-lg text-stone-500">⌕</button>
          </form>
          <button type="button" onClick={signOut} className="shrink-0 rounded-full border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-50">Sign out</button>
        </div>
        <form onSubmit={submitSearch} role="search" className="mx-4 mb-2 flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 sm:hidden">
          <input type="search" aria-label="Search similar mobiles" placeholder="Search mobiles" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400" />
          {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="text-lg leading-none text-stone-500">×</button>}
          <button type="submit" aria-label="Search" className="text-lg text-stone-500">⌕</button>
        </form>
        <nav aria-label="Shop navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto border-t border-stone-100 px-4 py-3 text-xs text-stone-700 sm:px-8 sm:text-sm">
          <Link href="/dashboard">Home</Link>
          <Link href="/dashboard#brand-mobiles">All Mobiles</Link>
          <Link href="/dashboard#brand-mobiles">Latest Launches</Link>
          <Link href="/dashboard#deals">Trending Deals</Link>
          <Link href="/dashboard#brand-mobiles">Best Offers</Link>
        </nav>
      </header>

      {notice && (
        <div role="status" className="fixed right-4 top-4 z-40 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950 shadow-lg">
          {notice}
        </div>
      )}

      <div className="mx-auto max-w-6xl space-y-4 px-4 py-5 sm:px-6 sm:py-7">
        <div>
          <Link href="/dashboard" className="text-sm font-semibold text-orange-800 hover:underline">← Back to dashboard</Link>
        </div>
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:p-6 lg:gap-8 lg:p-8">
            <div className="p-3 md:p-0">
              <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-2xl bg-[#fdf1e9] sm:h-96 lg:h-[480px]">
                {selectedVariant?.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedVariant.image_url} alt={product.product_name} className="h-full w-full object-contain p-6 sm:p-10" />
                ) : <span className="text-sm text-stone-500">Product image not added</span>}
              </div>
              {product.variants.length > 1 && (
                <div className="flex justify-center gap-1.5 pt-3">
                  {product.variants.map((variant) => (
                    <button key={variant.variant_id} type="button" aria-label={`View ${variant.color} variant`} aria-pressed={variant.variant_id === selectedVariant?.variant_id} onClick={() => setSelectedVariantId(variant.variant_id)} className={`h-2.5 w-2.5 rounded-full ${variant.variant_id === selectedVariant?.variant_id ? "bg-orange-500" : "bg-slate-300"}`} />
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4 px-4 pb-6 pt-2 sm:px-6 lg:px-0 lg:py-3">
              <section>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-wide text-orange-800">{product.brandName}</p>
                    <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{product.product_name}</h1>
                  </div>
                  {selectedVariant && (
                    <button type="button" onClick={() => beginEdit(product, selectedVariant)} className="shrink-0 rounded-full border border-orange-200 px-3 py-2 text-xs font-bold text-orange-800 hover:bg-orange-50">Edit</button>
                  )}
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{product.description || `${product.product_name} by ${product.brandName}.`}</p>
              </section>
              {configurations.length > 0 && (
                <section>
                  <h2 className="text-sm font-bold">Storage and RAM</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {configurations.map((variant) => (
                      <button key={`${variant.ram_gb}-${variant.storage_gb}`} type="button" aria-pressed={selectedVariant?.ram_gb === variant.ram_gb && selectedVariant.storage_gb === variant.storage_gb} onClick={() => setSelectedVariantId(variant.variant_id)} className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-medium hover:border-orange-500 sm:text-sm ${selectedVariant?.ram_gb === variant.ram_gb && selectedVariant.storage_gb === variant.storage_gb ? "border-orange-600 bg-orange-50 text-orange-900" : "border-slate-300"}`}>
                        {variant.ram_gb} GB RAM · {variant.storage_gb} GB
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {colors.length > 0 && (
                <section>
                  <h2 className="text-sm font-bold">Color: {selectedVariant?.color}</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {colors.map((variant) => (
                      <button key={variant.variant_id} type="button" aria-pressed={variant.variant_id === selectedVariant?.variant_id} onClick={() => setSelectedVariantId(variant.variant_id)} className={`min-h-10 rounded-xl border px-3 py-2 text-xs sm:text-sm ${variant.variant_id === selectedVariant?.variant_id ? "border-orange-600 bg-orange-50 font-bold text-orange-900" : "border-slate-300"}`}>
                        {variant.color}{variant.stock_quantity <= 0 ? " · Out of stock" : ""}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {selectedVariant && (
                <section className="flex flex-col gap-1 py-2">
                  <Image src="/promotions/tempting-price.png" alt="Arudra's Tempting Price" width={201} height={40} className="h-auto w-[201px] max-w-full object-contain object-left" />
                  {savings > 0 && <p className="text-sm text-slate-500 line-through">MRP {money.format(selectedVariant.mrp_price ?? selectedVariant.price)}</p>}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{money.format(selectedVariant.price)}</p>
                    {discount > 0 && <p className="text-sm font-bold text-green-700">Save {money.format(savings)} ({discount}% off)</p>}
                  </div>
                  <p className={`text-sm font-medium ${selectedVariant.stock_quantity > 0 ? "text-green-700" : "text-red-700"}`}>
                    {selectedVariant.stock_quantity > 0 ? `${selectedVariant.stock_quantity} in stock` : "Currently out of stock"}
                  </p>
                  <p className="text-xs text-stone-500">SKU: {selectedVariant.sku}</p>
                </section>
              )}
            </div>
          </div>
        </article>

        {form && selectedVariant && (
          <div id="edit-product">
            <EditForm
              brands={catalog.brands}
              form={form}
              saving={saving}
              onChange={changeForm}
              onSubmit={saveProduct}
              onCancel={cancelEdit}
            />
          </div>
        )}

        <section aria-label="Arudra's customer support" className="rounded-2xl border border-stone-200 bg-white px-4 py-4 shadow-sm sm:px-7">
          <h2 className="mb-4 text-center text-lg font-semibold tracking-tight sm:text-left sm:text-xl">Arudra&apos;s Support</h2>
          <div className="grid grid-cols-3 divide-x divide-stone-300 text-center">
            <p className="px-2 text-xs font-semibold sm:text-sm">DTDC Safe<br />Delivery</p>
            <p className="px-2 text-xs font-semibold sm:text-sm">Return in<br />7 Days</p>
            <p className="px-2 text-xs font-semibold sm:text-sm">1 Year<br />Warranty</p>
          </div>
        </section>

        <section id="similar-searches" aria-label="Similar searches" className="rounded-3xl bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black sm:text-2xl">Similar Searches</h2>
              <p className="mt-1 text-xs text-stone-500">{relatedProducts.length} {relatedProducts.length === 1 ? "mobile" : "mobiles"}</p>
            </div>
            <form onSubmit={submitSearch} role="search" className="flex w-full max-w-sm items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2">
              <input type="search" aria-label="Filter similar mobiles" placeholder="Search similar mobiles" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400" />
              {search && <button type="button" aria-label="Clear similar search" onClick={() => setSearch("")} className="text-lg leading-none text-stone-500">×</button>}
              <button type="submit" aria-label="Search similar mobiles" className="text-lg text-stone-500">⌕</button>
            </form>
          </div>
          {relatedProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {relatedProducts.map((item) => {
                const variant = item.variants.find((option) => option.stock_quantity > 0) ?? item.variants[0];
                return (
                  <article key={item.product_id} className="group flex min-w-0 flex-col rounded-2xl border border-stone-200 p-3 shadow-sm transition-shadow hover:shadow-md">
                    <Link href={`/dashboard/products/${encodeURIComponent(item.slug)}`} aria-label={`View ${item.product_name}`} className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#fdf1e9] p-3 sm:h-44">
                      {variant.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={variant.image_url} alt={item.product_name} loading="lazy" className="h-full w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                      ) : <span className="text-xs text-stone-500">Image not added</span>}
                    </Link>
                    <h3 className="mt-3 line-clamp-2 min-h-10 text-sm font-bold sm:text-base">
                      <Link href={`/dashboard/products/${encodeURIComponent(item.slug)}`} className="hover:underline">{item.product_name}</Link>
                    </h3>
                    <p className="mt-1 text-xs font-medium text-stone-500">{item.brandName}</p>
                    <p className="mt-1 text-xs text-stone-500">{variant.ram_gb} GB RAM · {variant.storage_gb} GB · {variant.color}</p>
                    <div className="mt-auto pt-2">
                      {variant.mrp_price != null && variant.mrp_price > variant.price && <p className="text-xs text-stone-500 line-through">{money.format(variant.mrp_price)}</p>}
                      <p className="text-lg font-black text-green-700">{money.format(variant.price)}</p>
                      <p className="mt-1 text-xs text-stone-500">{variant.stock_quantity > 0 ? "In stock" : "Out of stock"}</p>
                      <Link href={`/dashboard/products/${encodeURIComponent(item.slug)}?edit=${variant.variant_id}`} className="mt-3 inline-flex w-full justify-center rounded-full border border-orange-300 px-3 py-2 text-sm font-semibold text-orange-800 hover:bg-orange-50">Edit product</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl bg-stone-50 p-5 text-sm text-stone-600">
              {search ? "No similar mobiles match your search." : "No other active mobiles are available."}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
