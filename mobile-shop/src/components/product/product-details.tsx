"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddToCartButton, BuyNowButton } from "@/components/product/product-actions";
import { RelatedProducts } from "@/components/product/related-products";
import type { Variant } from "../home/all-mobiles";
import temptingPrice from "../../app/tempting price.png";
import "./product-details.css";

type Product = {
  product_id: number;
  product_name: string;
  description: string | null;
  brand_id: number;
  brands: { brand_id: number; brand_name: string };
  product_variants: Variant[];
};

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const configuration = (variant: Variant) => variant.ram_gb + "-" + variant.storage_gb;
const isInStock = (variant: Variant) => (variant.stock_quantity ?? 0) > 0;

export function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  return <ProductDetailsForSlug key={slug} slug={slug} />;
}

function ProductDetailsForSlug({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      const { data, error } = await createClient()
        .from("products")
        .select(`
          product_id, product_name, description, brand_id,
          brands (brand_id, brand_name),
          product_variants (
            variant_id, ram_gb, storage_gb, color, price, mrp_price,
            image_url, stock_quantity, is_active
          )
        `)
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (!active) return;
      if (!error && data) setProduct(data as unknown as Product);
      setLoading(false);
    }

    void loadProduct();
    return () => { active = false; };
  }, [slug]);

  if (loading) return <main className="product-page"><div className="product-container" role="status">Loading product…</div></main>;
  if (!product) return (
    <main className="product-page">
      <div className="product-container">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link href="/" className="text-orange-800 underline">Return home</Link>
      </div>
    </main>
  );

  const activeVariants = product.product_variants.filter((item) => item.is_active !== false);
  const variant = activeVariants.find((item) => item.variant_id === selectedId) ?? activeVariants.find(isInStock) ?? activeVariants[0];
  const byConfiguration = new Map<string, Variant[]>();
  for (const item of activeVariants) {
    const key = configuration(item);
    const group = byConfiguration.get(key);
    if (group) group.push(item);
    else byConfiguration.set(key, [item]);
  }
  const selectedConfiguration = variant ? configuration(variant) : "";
  const availableColors = byConfiguration.get(selectedConfiguration) ?? [];
  const mrp = variant?.mrp_price ?? null;
  const savings = variant && mrp != null ? Math.max(0, mrp - variant.price) : 0;
  const discount = savings > 0 && mrp ? Math.round(savings / mrp * 100) : 0;
  const cartItem = variant ? {
    variantId: variant.variant_id,
    productId: product.product_id,
    productName: product.product_name,
    brandName: product.brands.brand_name,
    imageUrl: variant.image_url ?? "",
    ramGb: variant.ram_gb,
    storageGb: variant.storage_gb,
    price: variant.price,
    mrpPrice: mrp ?? variant.price,
  } : null;

  return (
    <main className="product-page">
      <div className="product-container">
        <article className="product-summary">
          <div className="product-gallery">
            <div className="product-photo">
              {variant?.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={variant.image_url} alt={[product.product_name, variant.color].filter(Boolean).join(" · ")} />
              ) : <p className="text-sm text-stone-600">Image unavailable</p>}
            </div>
            {activeVariants.length > 1 && (
              <div className="product-thumbnails" role="group" aria-label="Variant gallery">
                {activeVariants.map((item) => (
                  <button type="button" key={item.variant_id} className="product-thumbnail"
                    aria-pressed={item.variant_id === variant?.variant_id}
                    aria-label={["View", item.color, item.ram_gb + " GB RAM", item.storage_gb + " GB storage"].filter(Boolean).join(" ")}
                    onClick={() => setSelectedId(item.variant_id)}>
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image_url} alt="" loading="lazy" />
                    ) : <span className="text-xs">{item.storage_gb} GB</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info">
            <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{product.product_name}</h1>
            {product.description && <p className="mt-2 text-sm leading-relaxed text-stone-600">{product.description}</p>}

            {byConfiguration.size > 0 && (
              <fieldset className="mt-4 min-w-0">
                <legend className="text-sm font-bold">RAM and storage</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...byConfiguration].map(([key, group]) => {
                    const [item] = group;
                    const available = group.some(isInStock);
                    return <button type="button" key={key} className="product-option"
                      aria-pressed={key === selectedConfiguration} data-unavailable={!available}
                      onClick={() => {
                        const next = group.find((candidate) => candidate.color === variant?.color && isInStock(candidate))
                          ?? group.find(isInStock) ?? item;
                        setSelectedId(next.variant_id);
                      }}>
                      {item.ram_gb} GB RAM · {item.storage_gb} GB{available ? "" : " · Out of stock"}
                    </button>;
                  })}
                </div>
              </fieldset>
            )}
            {availableColors.some((item) => item.color) && (
              <fieldset className="mt-4 min-w-0">
                <legend className="text-sm font-bold">Color{variant?.color && " · " + variant.color}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {availableColors.map((item) => (
                    <button type="button" key={item.variant_id} className="product-option"
                      aria-pressed={item.variant_id === variant?.variant_id} data-unavailable={!isInStock(item)}
                      onClick={() => setSelectedId(item.variant_id)}>
                      {item.color ?? "Unspecified"}{isInStock(item) ? "" : " · Out of stock"}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {variant && cartItem ? (
              <>
                <section className="product-pricing" aria-label="Price and availability" aria-live="polite">
                  <Image src={temptingPrice} alt="Arudra’s Tempting Price" className="h-auto w-44 max-w-full" />
                  {mrp != null && <p className="mt-1 text-sm text-stone-600">MRP <span className={savings ? "line-through" : undefined}>{currency.format(mrp)}</span></p>}
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <p className="text-3xl font-bold tracking-tight tabular-nums">{currency.format(variant.price)}</p>
                    {savings > 0 && <p className="text-sm font-semibold text-green-800">Save {currency.format(savings)}{discount > 0 && " (" + discount + "% off)"}</p>}
                  </div>
                  <p className={isInStock(variant) ? "text-sm font-medium text-green-800" : "text-sm font-medium text-red-800"}>
                    {isInStock(variant) ? variant.stock_quantity + " in stock" : "Currently out of stock"}
                  </p>
                </section>
                <div className="product-purchase">
                  <BuyNowButton item={cartItem} disabled={!isInStock(variant)} className="product-action product-action-primary" />
                  <AddToCartButton item={cartItem} disabled={!isInStock(variant)} className="w-full" />
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`I'm interested in ${product.brands.brand_name} ${product.product_name}, ${variant.ram_gb} GB RAM, ${variant.storage_gb} GB storage${variant.color ? `, ${variant.color}` : ""} (${currency.format(variant.price)}).`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="product-action product-whatsapp"
                  >
                    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none">
                      <path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.5L3.5 20.5l1.4-4.3a8.5 8.5 0 1 1 15.6-4.6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                      <path d="M8.2 7.6c.3-.3.7-.4 1-.1l1 1.5c.2.3.2.6 0 .9l-.6.7a6.8 6.8 0 0 0 3.8 3.8l.7-.6c.3-.2.6-.2.9 0l1.5 1c.3.3.2.7-.1 1-1 1-2 1.1-3.1.7a10.5 10.5 0 0 1-5.8-5.8c-.4-1.1-.3-2.1.7-3.1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    Order through WhatsApp
                  </a>
                </div>
              </>
            ) : <p className="mt-4 text-sm font-medium text-stone-600">Currently unavailable</p>}
          </div>
        </article>
        <section aria-labelledby="product-support-title" className="product-support">
          <h2 id="product-support-title" className="mb-3 text-lg font-bold tracking-tight sm:text-xl">Arudra&apos;s Support</h2>
          <ul>
            <li>
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none">
                  <path d="M5 14h23v20H5zM28 21h8l7 8v5H28z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="14" cy="36" r="3.5" fill="white" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="36" cy="36" r="3.5" fill="white" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M9 10h13M6 6h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              <span>DTDC Safe<br /> Delivery</span>
            </li>
            <li>
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none">
                  <path d="m24 5 17 9.5v19L24 43 7 33.5v-19L24 5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="m7.5 14.5 16.5 9 16.5-9M24 24v19M15.5 9.8l17 9.6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="m30 30 9 9m0-7v7h-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              <span>Return in<br /> 7 Days</span>
            </li>
            <li>
              <svg aria-hidden="true" viewBox="0 0 48 48" fill="none">
                  <rect x="7" y="10" width="32" height="31" rx="5" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M15 5v10M31 5v10M7 19h32" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="36" cy="34" r="8" fill="white" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M36 29v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              <span>1 Year<br /> Warranty</span>
            </li>
          </ul>
        </section>
        <RelatedProducts currentProductId={product.product_id} brandId={product.brand_id} reference={variant} />
      </div>
    </main>
  );
}
