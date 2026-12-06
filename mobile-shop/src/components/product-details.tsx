"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddToCartButton, BuyNowButton } from "@/components/product-actions";
import { RelatedProducts } from "@/components/related-products";

type Variant = {
  variant_id: number;
  ram_gb: number;
  storage_gb: number;
  color: string;
  price: number;
  mrp_price: number | null;
  image_url: string | null;
  stock_quantity: number;
  is_active: boolean | null;
};

type Product = {
  product_id: number;
  product_name: string;
  description: string | null;
  brand_id: number;
  brands: { brand_id: number; brand_name: string };
  product_variants: Variant[];
};

// 5-point star, drawn with clip-path so no extra CSS file is needed.
const STAR_CLIP =
  "polygon(50% 0%, 61.8% 35.4%, 97.6% 35.4%, 68.6% 57.3%, 79.4% 91.2%, 50% 70.3%, 20.6% 91.2%, 31.4% 57.3%, 2.4% 35.4%, 38.2% 35.4%)";

export function ProductDetails() {
  const params = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [variant, setVariant] = useState<Variant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProduct() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select(`
          product_id,
          product_name,
          description,
          brand_id,
          brands (brand_id, brand_name),
          product_variants (
            variant_id,
            ram_gb,
            storage_gb,
            color,
            price,
            mrp_price,
            image_url,
            stock_quantity,
            is_active
          )
        `)
        .eq("slug", params.slug)
        .eq("is_active", true)
        .maybeSingle();

      if (!error && data) {
        const loaded = data as unknown as Product;
        setProduct(loaded);
        setVariant(
          loaded.product_variants.find((item) => item.is_active !== false) ??
            loaded.product_variants[0] ??
            null,
        );
      }
      setLoading(false);
    }

    loadProduct();
  }, [params.slug]);

  if (loading) {
    return <main className="min-h-screen bg-slate-100 p-8">Loading product...</main>;
  }
  if (!product) {
    return (
      <main className="min-h-screen bg-slate-100 p-8 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link href="/" className="mt-5 inline-block text-orange-600">Return home</Link>
      </main>
    );
  }

  const savings =
    variant?.mrp_price && variant.mrp_price > variant.price
      ? variant.mrp_price - variant.price
      : 0;
  const discount = savings > 0 ? Math.round((savings / variant!.mrp_price!) * 100) : 0;

  const activeVariants = product.product_variants.filter(
    (item) => item.is_active !== false,
  );
  const selectedConfiguration = variant
    ? `${variant.ram_gb}-${variant.storage_gb}`
    : "";
  const configurations = Array.from(
    new Map(
      activeVariants.map((item) => [`${item.ram_gb}-${item.storage_gb}`, item]),
    ).values(),
  );
  const availableColors = activeVariants.filter(
    (item) => `${item.ram_gb}-${item.storage_gb}` === selectedConfiguration,
  );

  const cartItem = variant
    ? {
        variantId: variant.variant_id,
        productId: product.product_id,
        productName: product.product_name,
        brandName: product.brands.brand_name,
        imageUrl: variant.image_url ?? "/phone-placeholder.svg",
        ramGb: variant.ram_gb,
        storageGb: variant.storage_gb,
        price: variant.price,
        mrpPrice: variant.mrp_price ?? variant.price,
      }
    : null;

  return (
    <main className="min-h-screen bg-[#f5f5f5]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <Link href="/" className="font-black">Arudra Mobiles</Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">
        <article className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:p-8">
            {/* ===== Hero card ===== */}
            <div className="p-3 lg:p-0">
              <div className="relative h-[430px] overflow-hidden rounded-3xl bg-[#f5ebe6] sm:h-[520px] lg:h-[600px]">
              {/* Yellow star (outline layer) */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[44%] aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 bg-yellow-400 lg:w-[112%]"
                style={{ clipPath: STAR_CLIP }}
              />
              {/* Orange star (on top, slightly smaller so yellow shows as an edge) */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[45%] aspect-square w-[142%] -translate-x-1/2 -translate-y-1/2 bg-orange-500 lg:w-[106%]"
                style={{ clipPath: STAR_CLIP }}
              />

              {/* Top-left badge */}
              <span className="absolute left-0 top-3 z-20 rounded-r-md bg-yellow-300 px-3 py-1 text-sm font-semibold text-slate-900">
                {product.brands.brand_name} on Duty 🔥
              </span>

              {/* Top-right mascot */}
              

              {/* Phone image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={variant?.image_url || "/phone-placeholder.svg"}
                alt={product.product_name}
                className="absolute left-1/2 top-[48%] z-10 max-h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-2xl lg:max-h-[68%] lg:w-[78%]"
              />

              {/* Bottom ribbon */}
              {savings > 0 && (
                <div className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 border-2 border-yellow-300 bg-yellow-300 px-4 py-1 shadow-md">
                  <p className="whitespace-nowrap text-2xl font-black text-green-800 sm:text-3xl">
                    {savings.toLocaleString("en-IN")}/-{" "}
                    <span className="font-medium text-slate-800">Off</span>
                  </p>
                </div>
              )}
              </div>

              {/* Variant dots */}
              {activeVariants.length > 1 && (
                <div className="flex justify-center gap-1.5 pt-3">
                  {activeVariants.map((item) => (
                    <button
                      type="button"
                      key={item.variant_id}
                      onClick={() => setVariant(item)}
                      aria-label={`View ${item.color} ${item.ram_gb} GB RAM ${item.storage_gb} GB storage`}
                      className={`h-2.5 w-2.5 rounded-full ${
                        item.variant_id === variant?.variant_id
                          ? "bg-orange-500"
                          : "bg-slate-300"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ===== Details ===== */}
            <div className="space-y-5 px-4 pb-6 pt-2 sm:px-6 lg:px-0 lg:py-3">
            <section>
              <p className="text-xs font-black uppercase tracking-wide text-orange-600">
                {product.brands.brand_name}
              </p>
              <h1 className="mt-1 text-xl font-black leading-tight sm:text-2xl">
                {product.product_name}
              </h1>
              {/* <h2 className="mt-3 text-sm font-bold">Description</h2> */}
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {product.description ||
                  `${product.product_name} by ${product.brands.brand_name}.`}
              </p>
            </section>

            {variant && configurations.length > 0 && (
              <section className="border-t border-slate-200 pt-4">
                <h2 className="text-sm font-bold">Storage and RAM</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {configurations.map((item) => (
                    <button
                      type="button"
                      key={`${item.ram_gb}-${item.storage_gb}`}
                      onClick={() => {
                        const nextVariant =
                          activeVariants.find(
                            (candidate) =>
                              candidate.ram_gb === item.ram_gb &&
                              candidate.storage_gb === item.storage_gb,
                          ) ?? item;
                        setVariant(nextVariant);
                      }}
                      className={`rounded-md border px-3 py-2 text-xs font-medium sm:text-sm ${
                        selectedConfiguration === `${item.ram_gb}-${item.storage_gb}`
                          ? "border-sky-500 bg-sky-50 text-sky-800"
                          : "border-slate-300"
                      }`}
                    >
                      {item.storage_gb} GB + {item.ram_gb} GB
                    </button>
                  ))}
                </div>
              </section>
            )}

            {availableColors.length > 0 && (
              <section className="border-t border-slate-200 pt-4">
                <h2 className="text-sm font-bold">Color: {variant?.color}</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {availableColors.map((item) => (
                    <button
                      type="button"
                      key={item.variant_id}
                      onClick={() => setVariant(item)}
                      className={`rounded-md border px-3 py-2 text-xs sm:text-sm ${
                        item.variant_id === variant?.variant_id
                          ? "border-sky-500 bg-sky-50 font-bold text-sky-800"
                          : "border-slate-300"
                      }`}
                    >
                      {item.color}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {variant && (
              <section className="border-t border-slate-200 pt-4">
                <div className="relative mb-4 h-[64px] w-[240px]">
                  <span
                    className="absolute left-0 top-[22px] h-[36px] w-[234px] bg-[#F26921]"
                    aria-hidden="true"
                  />
                  <span className="absolute left-[6px] top-[15px] flex h-[36px] w-[226px] items-center justify-center whitespace-nowrap bg-[#FFE500] font-bold text-[20px] leading-none text-[#067E06]">
                    Tempting Price
                  </span>
                  <span
                    className="absolute left-0 top-0 flex h-[30px] w-[104px] rotate-[2.21deg] items-center justify-center whitespace-nowrap font-bold text-[16px] leading-[30px] tracking-[0.03em] text-white [-webkit-text-stroke:4px_#F26921] [paint-order:stroke_fill]"
                  >
                    Arudra&apos;s
                  </span>
                </div>
                {savings > 0 && (
                  <p className="mt-2 text-sm text-slate-500 line-through">
                    MRP ₹{variant.mrp_price!.toLocaleString("en-IN")}
                  </p>
                )}
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <p className="text-3xl font-black sm:text-4xl">
                    ₹{variant.price.toLocaleString("en-IN")}
                  </p>
                  {discount > 0 && (
                    <p className="text-sm font-bold text-green-700">
                      Save ₹{savings.toLocaleString("en-IN")} ({discount}% off)
                    </p>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {variant.stock_quantity > 0
                    ? `${variant.stock_quantity} in stock`
                    : "Currently out of stock"}
                </p>
              </section>
            )}

            {variant && cartItem && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <AddToCartButton
                  item={cartItem}
                  disabled={variant.stock_quantity <= 0}
                  className="w-full rounded-full bg-[#F26921] px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
                />
                <BuyNowButton
                  item={cartItem}
                  disabled={variant.stock_quantity <= 0}
                  className="w-full rounded-full bg-[#29963E] px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled
                  aria-label="Order through WhatsApp (coming soon)"
                  className="w-full rounded-full bg-[#29963E] px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-70 sm:col-span-2"
                >
                  Order through WhatsApp
                </button>
              </div>
            )}
            </div>
          </div>
        </article>
        <RelatedProducts
          key={`${product.brand_id}-${product.product_id}`}
          brandId={product.brand_id}
          brandName={product.brands.brand_name}
          currentProductId={product.product_id}
        />
      </div>
    </main>
  );
}
