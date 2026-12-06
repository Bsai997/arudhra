"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddToCartButton, BuyNowButton } from "@/components/product-actions";
import { RelatedProducts } from "@/components/related-products";
import temptingPrice from "../app/tempting price.png";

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
        <Link href="/" className="mt-5 inline-block text-orange-800">Return home</Link>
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
    <main className="min-h-screen bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:p-6 lg:gap-8 lg:p-8">
            {/* ===== Hero card ===== */}
            <div className="p-3 md:p-0">
              <div className="relative h-72 overflow-hidden rounded-2xl bg-[#fdf1e9] sm:h-96 lg:h-[480px]">
                {/* Phone image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={variant?.image_url || "/phone-placeholder.svg"}
                  alt={product.product_name}
                  className="absolute inset-0 h-full w-full object-contain p-6 sm:p-10"
                />

              </div>

              {/* Variant dots */}
              {activeVariants.length > 1 && (
                <div className="flex justify-center gap-1.5 pt-3">
                  {activeVariants.map((item) => (
                    <button
                      type="button"
                      key={item.variant_id}
                      aria-pressed={item.variant_id === variant?.variant_id}
                      onClick={() => setVariant(item)}
                      aria-label={`View ${item.color} ${item.ram_gb} GB RAM ${item.storage_gb} GB storage`}
                      className={`h-2.5 w-2.5 rounded-full ${item.variant_id === variant?.variant_id
                          ? "bg-orange-500"
                          : "bg-slate-300"
                        }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ===== Details ===== */}
            <div className="space-y-0 px-4 pb-6 pt-2 sm:px-6 lg:px-0 lg:py-3">
              <section>
                <p className="text-xs font-black uppercase tracking-wide text-orange-800">
                  {product.brands.brand_name}
                </p>
                <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                  {product.product_name}
                </h1>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {product.description ||
                    `${product.product_name} by ${product.brands.brand_name}.`}
                </p>
              </section>

              {variant && configurations.length > 0 && (
                <section className="mt-4 pt-0">
                  <h2 className="text-sm font-bold">Storage and RAM</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {configurations.map((item) => (
                      <button
                        type="button"
                        key={`${item.ram_gb}-${item.storage_gb}`}
                        aria-pressed={selectedConfiguration === `${item.ram_gb}-${item.storage_gb}`}
                        onClick={() => {
                          const nextVariant =
                            activeVariants.find(
                              (candidate) =>
                                candidate.ram_gb === item.ram_gb &&
                                candidate.storage_gb === item.storage_gb,
                            ) ?? item;
                          setVariant(nextVariant);
                        }}
                        className={`min-h-10 rounded-xl border px-3 py-2 hover:border-orange-500 focus-visible:outline-2 focus-visible:outline-orange-700 text-xs font-medium sm:text-sm ${selectedConfiguration === `${item.ram_gb}-${item.storage_gb}`
                            ? "border-orange-600 bg-orange-50 text-orange-900"
                            : "border-slate-300"
                          }`}
                      >
                        {item.ram_gb} GB RAM · {item.storage_gb} GB
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {availableColors.length > 0 && (
                <section className="mt-4 pt-0">
                  <h2 className="text-sm font-bold">Color: {variant?.color}</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {availableColors.map((item) => (
                      <button
                        type="button"
                        key={item.variant_id}
                        aria-pressed={item.variant_id === variant?.variant_id}
                        onClick={() => setVariant(item)}
                        className={`min-h-10 rounded-xl border px-3 py-2 hover:border-orange-500 focus-visible:outline-2 focus-visible:outline-orange-700 text-xs sm:text-sm ${item.variant_id === variant?.variant_id
                            ? "border-orange-600 bg-orange-50 font-bold text-orange-900"
                            : "border-slate-300"
                          }`}
                      >
                        {item.color}{item.stock_quantity <= 0 ? " · Out of stock" : ""}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {variant && (
                <section className="flex flex-col gap-1 py-4">
                  <Image
                    src={temptingPrice}
                    alt="Arudhra's Tempting Price"
                    className="h-auto w-[201px] max-w-full object-contain object-left"
                    priority
                  />

                  <div className="flex flex-col gap-1">
                    {savings > 0 && (
                      <p className="text-sm text-slate-500 line-through">
                        MRP ₹{variant.mrp_price!.toLocaleString("en-IN")}
                      </p>
                    )}

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                        ₹{variant.price.toLocaleString("en-IN")}
                      </p>
                      {discount > 0 && (
                        <p className="text-sm font-bold text-green-700">
                          Save ₹{savings.toLocaleString("en-IN")} ({discount}% off)
                        </p>
                      )}
                    </div>
                  </div>

                  <p
                    className={`text-sm font-medium ${variant.stock_quantity > 0 ? "text-green-700" : "text-red-700"
                      }`}
                  >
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
                    className="w-full rounded-full border border-orange-600 bg-white px-4 py-3 text-sm font-bold text-orange-900 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <BuyNowButton
                    item={cartItem}
                    disabled={variant.stock_quantity <= 0}
                    className="w-full rounded-full bg-[#F26921] px-4 py-3 text-sm font-black text-white hover:bg-[#DE5E1C] disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled
                    aria-label="Order through WhatsApp (coming soon)"
                    className="w-full rounded-full border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-stone-600 disabled:cursor-not-allowed sm:col-span-2"
                  >
                    WhatsApp ordering unavailable
                  </button>
                </div>
              )}
            </div>
          </div>
        </article>
        <section
          aria-label="Arudra's customer support"
          className="mx-auto max-w-6xl rounded-2xl border border-stone-200 bg-white px-4 py-4 shadow-sm sm:px-7"
        >
          <h2 className="mb-4 text-center text-lg font-semibold tracking-tight sm:text-left sm:text-xl">
            Arudra&apos;s Support
          </h2>
          <div className="grid grid-cols-3 divide-x divide-stone-300">
            <div className="flex flex-col items-center gap-1 px-2 text-center">
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className="h-9 w-9 text-[#F26921] sm:h-11 sm:w-11">
                <path d="M5 14h23v20H5zM28 21h8l7 8v5H28z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="14" cy="36" r="3.5" fill="white" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="36" cy="36" r="3.5" fill="white" stroke="currentColor" strokeWidth="1.8" />
                <path d="M9 10h13M6 6h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="text-xs font-semibold leading-tight sm:text-sm">DTDC Safe<br />Delivery</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-2 text-center">
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className="h-9 w-9 text-[#F26921] sm:h-11 sm:w-11">
                <path d="m24 5 17 9.5v19L24 43 7 33.5v-19L24 5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m7.5 14.5 16.5 9 16.5-9M24 24v19M15.5 9.8l17 9.6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m30 30 9 9m0-7v7h-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-xs font-semibold leading-tight sm:text-sm">Return in<br />7 Days</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-2 text-center">
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className="h-9 w-9 text-[#F26921] sm:h-11 sm:w-11">
                <rect x="7" y="10" width="32" height="31" rx="5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M15 5v10M31 5v10M7 19h32" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="36" cy="34" r="8" fill="white" stroke="currentColor" strokeWidth="1.8" />
                <path d="M36 29v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="text-xs font-semibold leading-tight sm:text-sm">1 Year<br />Warranty</span>
            </div>
          </div>
        </section>
        <RelatedProducts
          key={`${product.brand_id}-${product.product_id}`}
          currentProductId={product.product_id}
        />
      </div>
    </main>
  );
}
