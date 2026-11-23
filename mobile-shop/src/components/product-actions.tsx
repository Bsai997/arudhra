"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type CartVariant = {
  variantId: number;
  productId: number;
  productName: string;
  brandName: string;
  imageUrl: string;
  ramGb: number;
  storageGb: number;
  price: number;
  mrpPrice: number;
};

type ActionProps = {
  item: CartVariant;
  quantity?: number;
  className?: string;
  disabled?: boolean;
};

export function AddToCartButton({
  item,
  quantity = 1,
  className = "",
  disabled = false,
}: ActionProps) {
  async function addToCart() {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const key = "arudhra-cart";
    const stored = JSON.parse(window.localStorage.getItem(key) ?? "[]") as Array<
      CartVariant & { quantity: number }
    >;
    const existing = Array.isArray(stored) ? stored : [];
    const found = existing.find((entry) => entry.variantId === item.variantId);
    const updated = found
      ? existing.map((entry) =>
          entry.variantId === item.variantId
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry,
        )
      : [...existing, { ...item, quantity }];

    window.localStorage.setItem(key, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("cart-updated"));

    if (!data.session) {
      window.dispatchEvent(new CustomEvent("open-auth-modal"));
      return;
    }

    const { data: existingCart, error: cartError } = await supabase
      .from("carts")
      .select("cart_id")
      .eq("user_id", data.session.user.id)
      .maybeSingle();
    if (cartError) {
      console.error("Unable to load database cart:", cartError);
      window.dispatchEvent(new CustomEvent("cart-sync-error"));
      return;
    }

    let cartId = existingCart?.cart_id;
    if (!cartId) {
      const { data: createdCart, error: createError } = await supabase
        .from("carts")
        .insert({ user_id: data.session.user.id })
        .select("cart_id")
        .single();
      if (createError) {
        console.error("Unable to create database cart:", createError);
        window.dispatchEvent(new CustomEvent("cart-sync-error"));
        return;
      }
      cartId = createdCart.cart_id;
    }

    const newQuantity =
      updated.find((entry) => entry.variantId === item.variantId)?.quantity ?? quantity;
    const { data: cartItem } = await supabase
      .from("cart_items")
      .select("cart_item_id")
      .eq("cart_id", cartId)
      .eq("variant_id", item.variantId)
      .maybeSingle();

    const { error: cartItemError } = cartItem
      ? await supabase
          .from("cart_items")
          .update({ quantity: newQuantity, updated_at: new Date().toISOString() })
          .eq("cart_item_id", cartItem.cart_item_id)
      : await supabase
          .from("cart_items")
          .insert({
            cart_id: cartId,
            variant_id: item.variantId,
            quantity: newQuantity,
          });

    if (cartItemError) {
      console.error("Unable to save cart item:", cartItemError);
      window.dispatchEvent(new CustomEvent("cart-sync-error"));
    }
  }

  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={disabled}
      className={
        className ||
        "mt-3 w-full rounded-full bg-amber-500 py-3 text-sm font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
      }
    >
      Add to Cart
    </button>
  );
}

export function BuyNowButton({
  item,
  quantity = 1,
  className = "",
  disabled = false,
}: ActionProps) {
  const router = useRouter();

  async function buyNow() {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      window.dispatchEvent(new CustomEvent("open-auth-modal"));
      return;
    }
    router.push(
      `/checkout?variant=${item.variantId}&quantity=${Math.max(1, quantity)}`,
    );
  }

  return (
    <button
      type="button"
      onClick={buyNow}
      disabled={disabled}
      className={
        className ||
        "mt-3 w-full rounded-full bg-orange-600 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
      }
    >
      Buy Now
    </button>
  );
}
