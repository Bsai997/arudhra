"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BuyNowButton } from "@/components/product-actions";

type CartItem = {
  productId: number;
  variantId: number;
  productName: string;
  brandName: string;
  imageUrl: string;
  ramGb: number;
  storageGb: number;
  price: number;
  mrpPrice: number;
  quantity: number;
};

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const stored = JSON.parse(
          window.localStorage.getItem("arudhra-cart") ?? "[]",
        ) as CartItem[];
        const localItems = Array.isArray(stored) ? stored : [];

        const supabase = createClient();
        const { data } = await supabase.auth.getSession();

        if (data.session) {
          const { data: cart } = await supabase
            .from("carts")
            .select("cart_id")
            .eq("user_id", data.session.user.id)
            .maybeSingle();

          if (cart) {
            const { data: cartRows } = await supabase
              .from("cart_items")
              .select(`
                variant_id,
                quantity,
                product_variants (
                  price,
                  mrp_price,
                  ram_gb,
                  storage_gb,
                  image_url,
                  products (
                    product_name,
                    brands (
                      brand_name
                    )
                  )
                )
              `)
              .eq("cart_id", cart.cart_id);

            if (cartRows) {
              const databaseItems = cartRows.map((row) => {
                const variant = row.product_variants as unknown as {
                  price: number;
                  mrp_price: number | null;
                  ram_gb: number;
                  storage_gb: number;
                  image_url: string | null;
                  products: {
                    product_name: string;
                    brands: { brand_name: string };
                  };
                };
                return {
                  productId: 0,
                  variantId: row.variant_id,
                  productName: variant.products.product_name,
                  brandName: variant.products.brands.brand_name,
                  imageUrl: variant.image_url ?? "/phone-placeholder.svg",
                  ramGb: variant.ram_gb,
                  storageGb: variant.storage_gb,
                  price: variant.price,
                  mrpPrice: variant.mrp_price ?? variant.price,
                  quantity: row.quantity,
                };
              });

              const merged = new Map<number, CartItem>();
              for (const item of localItems) merged.set(item.variantId, item);
              for (const item of databaseItems) {
                const localItem = merged.get(item.variantId);
                merged.set(item.variantId, {
                  ...item,
                  quantity: localItem
                    ? Math.max(localItem.quantity, item.quantity)
                    : item.quantity,
                });
              }
              setItems(Array.from(merged.values()));
              setReady(true);
              return;
            }
          }
        }

        setItems(localItems);
      } catch {
        setItems([]);
      }
      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  async function saveItems(updated: CartItem[], variantId?: number) {
    setItems(updated);
    window.localStorage.setItem("arudhra-cart", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("cart-updated"));

    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;

    const { data: cart } = await supabase
      .from("carts")
      .select("cart_id")
      .eq("user_id", data.session.user.id)
      .maybeSingle();
    if (!cart) return;

    if (variantId !== undefined) {
      const item = updated.find((entry) => entry.variantId === variantId);
      if (item) {
        await supabase
          .from("cart_items")
          .upsert(
            {
              cart_id: cart.cart_id,
              variant_id: variantId,
              quantity: item.quantity,
            },
            { onConflict: "cart_id,variant_id" },
          );
      } else {
        await supabase
          .from("cart_items")
          .delete()
          .eq("cart_id", cart.cart_id)
          .eq("variant_id", variantId);
      }
    }
  }

  function updateQuantity(variantId: number, change: number) {
    const updated = items
      .map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: item.quantity + change }
          : item,
      )
      .filter((item) => item.quantity > 0);
    saveItems(updated, variantId);
  }

  function removeItem(variantId: number) {
    saveItems(
      items.filter((item) => item.variantId !== variantId),
      variantId,
    );
  }

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <main className="min-h-screen bg-[#f1f3f6] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
          <Link href="/" className="font-black">
            Arudhra Mobiles
          </Link>
          <span className="text-sm text-slate-500">
            Cart <span className="font-bold">({itemCount})</span>
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-5">
        <section className="overflow-hidden rounded-sm bg-white shadow-sm">
          {ready && items.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <p className="text-2xl font-bold">Your cart is empty</p>
              <Link
                href="/"
                className="mt-5 inline-block rounded-sm bg-orange-500 px-8 py-3 font-bold text-white"
              >
                Continue Shopping
              </Link>
            </div>
          ) : (
            items.map((item) => (
              (() => {
                const mrpPrice =
                  item.mrpPrice && item.mrpPrice > item.price
                    ? item.mrpPrice
                    : null;
                const discount = mrpPrice
                  ? Math.round(((mrpPrice - item.price) / mrpPrice) * 100)
                  : 0;

                return (
              <article
                key={item.variantId}
                className="grid gap-4 border-b border-slate-200 p-5 sm:grid-cols-[140px_1fr_auto]"
              >
                <div className="flex h-36 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl || "/phone-placeholder.svg"}
                    alt={item.productName}
                    className="h-full w-full object-contain"
                  />
                </div>

                <div>
                  <h1 className="text-lg font-bold">
                    {item.brandName} {item.productName}
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    {item.ramGb} GB RAM · {item.storageGb} GB Storage
                  </p>
                  {mrpPrice && (
                    <p className="mt-3 text-sm text-slate-500 line-through">
                      MRP ₹{mrpPrice.toLocaleString("en-IN")}
                    </p>
                  )}
                  <p className="mt-1 text-xl font-black">
                    ₹{(item.price || 0).toLocaleString("en-IN")}
                  </p>
                  {discount > 0 && (
                    <p className="mt-1 text-sm font-bold text-green-700">
                      {discount}% off
                    </p>
                  )}

                  <div className="mt-5 flex items-center gap-5">
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, -1)}
                        className="h-8 w-8 rounded-full border border-slate-300"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="mx-3 min-w-8 border border-slate-200 px-3 py-1 text-center text-sm">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, 1)}
                        className="h-8 w-8 rounded-full border border-slate-300"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="text-sm font-bold uppercase"
                    >
                      Remove
                    </button>
                    <BuyNowButton
                      item={{
                        variantId: item.variantId,
                        productId: item.productId,
                        productName: item.productName,
                        brandName: item.brandName,
                        imageUrl: item.imageUrl,
                        ramGb: item.ramGb,
                        storageGb: item.storageGb,
                        price: item.price,
                        mrpPrice: item.mrpPrice,
                      }}
                      quantity={item.quantity}
                      className="rounded-sm bg-orange-600 px-5 py-2 text-sm font-black text-white"
                    />
                  </div>
                </div>

                <p className="text-sm text-slate-500">
                  Delivery in 2–5 days
                </p>
              </article>
                );
              })()
            ))
          )}

        </section>

        {ready && items.length > 0 && (
          <section className="mt-4 flex flex-col gap-4 rounded-sm bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Cart total</p>
              <p className="text-2xl font-black">
                ₹
                {items
                  .reduce((sum, item) => sum + item.price * item.quantity, 0)
                  .toLocaleString("en-IN")}
              </p>
            </div>
            <Link
              href="/checkout?mode=cart"
              className="rounded-sm bg-[#F26921] px-8 py-3 text-center font-black text-white"
            >
              Checkout
            </Link>
          </section>
        )}

      </div>
    </main>
  );
}
