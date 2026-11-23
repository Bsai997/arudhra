"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddToCartButton, BuyNowButton } from "@/components/product-actions";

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
  brands: { brand_name: string };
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
          brands (brand_name),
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

  const discount =
    variant?.mrp_price && variant.mrp_price > variant.price
      ? Math.round(((variant.mrp_price - variant.price) / variant.mrp_price) * 100)
      : 0;

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link href="/" className="font-black">Arudhra Mobiles</Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-6 rounded bg-white p-4 shadow-sm md:grid-cols-2">
          <div className="flex min-h-[420px] items-center justify-center rounded bg-slate-50 p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={variant?.image_url || "/phone-placeholder.svg"}
              alt={product.product_name}
              className="max-h-[480px] w-full object-contain"
            />
          </div>
          <div className="p-2 sm:p-4">
            <p className="text-sm font-bold uppercase text-orange-600">
              {product.brands.brand_name}
            </p>
            <h1 className="mt-2 text-3xl font-black">{product.product_name}</h1>
            {variant && (
              <div className="mt-5">
                <p className="text-sm text-slate-500">Choose variant</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.product_variants
                    .filter((item) => item.is_active !== false)
                    .map((item) => (
                      <button
                        type="button"
                        key={item.variant_id}
                        onClick={() => setVariant(item)}
                        className={`rounded border px-4 py-3 text-sm ${
                          item.variant_id === variant.variant_id
                            ? "border-orange-500 bg-orange-50 font-bold"
                            : "border-slate-300"
                        }`}
                      >
                        {item.ram_gb} GB RAM · {item.storage_gb} GB
                      </button>
                    ))}
                </div>
              </div>
            )}
            {variant && (
              <div className="mt-6">
                {variant.mrp_price && variant.mrp_price > variant.price && (
                  <p className="text-lg text-slate-500 line-through">
                    ₹{variant.mrp_price.toLocaleString("en-IN")}
                  </p>
                )}
                <div className="mt-1 flex items-baseline gap-3">
                  <p className="text-4xl font-black">
                    ₹{variant.price.toLocaleString("en-IN")}
                  </p>
                  {discount > 0 && (
                    <p className="font-bold text-green-700">{discount}% off</p>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {variant.color} · Stock: {variant.stock_quantity}
                </p>
              </div>
            )}
            {product.description && (
              <div className="mt-6 border-t border-slate-200 pt-5">
                <h2 className="font-bold">Description</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {product.description}
                </p>
              </div>
            )}
            <div className="mt-8 grid grid-cols-2 gap-3">
              {variant && (
                <>
                  <AddToCartButton
                    item={{
                      variantId: variant.variant_id,
                      productId: product.product_id,
                      productName: product.product_name,
                      brandName: product.brands.brand_name,
                      imageUrl: variant.image_url ?? "/phone-placeholder.svg",
                      ramGb: variant.ram_gb,
                      storageGb: variant.storage_gb,
                      price: variant.price,
                      mrpPrice: variant.mrp_price ?? variant.price,
                    }}
                    disabled={variant.stock_quantity <= 0}
                  />
                  <BuyNowButton
                    item={{
                      variantId: variant.variant_id,
                      productId: product.product_id,
                      productName: product.product_name,
                      brandName: product.brands.brand_name,
                      imageUrl: variant.image_url ?? "/phone-placeholder.svg",
                      ramGb: variant.ram_gb,
                      storageGb: variant.storage_gb,
                      price: variant.price,
                      mrpPrice: variant.mrp_price ?? variant.price,
                    }}
                    disabled={variant.stock_quantity <= 0}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
