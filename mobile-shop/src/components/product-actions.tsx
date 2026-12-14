"use client";

import { useRouter } from "next/navigation";
import "./product-actions.css";
import { useEffect, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { ThumbsUp } from "lucide-react";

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

function usePendingAction() {
  const running = useRef(false);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setPending(true);
    try {
      await action();
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return { pending, run };
}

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
  const { pending, run } = usePendingAction();
  const [addedVariantId, setAddedVariantId] = useState<number | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (feedbackTimeout.current) {
        clearTimeout(feedbackTimeout.current);
      }
    },
    [],
  );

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
    setAddedVariantId(item.variantId);
    if (feedbackTimeout.current) {
      clearTimeout(feedbackTimeout.current);
    }
    feedbackTimeout.current = setTimeout(() => {
      setAddedVariantId(null);
      feedbackTimeout.current = null;
    }, 2500);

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
      console.warn("Cart record unavailable; ensuring profile and cart:", cartError.message);
    }

    let cartId = existingCart?.cart_id;
    if (!cartId) {
      const { data: ensuredCartId, error: ensureError } = await supabase.rpc(
        "ensure_my_cart",
      );
      if (ensureError) {
        console.error("Unable to ensure database cart:", ensureError);
        window.dispatchEvent(new CustomEvent("cart-sync-error"));
        return;
      }
      cartId = ensuredCartId as number;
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

  const isAdded = addedVariantId === item.variantId;
return (
  <button
    type="button"
    onClick={() => void run(addToCart)}
    disabled={disabled || pending}
    className={"add-to-cart " + (className || "mt-3 w-full")}
    aria-live="polite"
  >
    {isAdded ? (
      <span className="inline-flex items-center justify-center gap-1.5">
        <span>Added</span>
        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
      </span>
    ) : (
      "Add to Cart"
    )}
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
  const { pending, run } = usePendingAction();
  const [navigating, startNavigation] = useTransition();

  async function buyNow() {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      window.dispatchEvent(new CustomEvent("open-auth-modal"));
      return;
    }
    startNavigation(() => {
      router.push(`/checkout?variant=${item.variantId}&quantity=${Math.max(1, quantity)}`);
    });
  }

  return (
    <button
      type="button"
      onClick={() => void run(buyNow)}
      disabled={disabled || pending || navigating}
      className={
        className ||
        "mt-3 w-full rounded-full bg-orange-600 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
      }
    >
      Buy Now
    </button>
  );
}
