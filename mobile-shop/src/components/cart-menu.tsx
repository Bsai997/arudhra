"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  productId: number;
  variantId: number;
  productName: string;
  brandName: string;
  imageUrl: string;
  ramGb: number;
  storageGb: number;
  price: number;
  quantity: number;
};

export function CartMenu() {
  const [items, setItems] = useState<CartItem[]>([]);

  function loadCart() {
    try {
      const stored = JSON.parse(
        window.localStorage.getItem("arudhra-cart") ?? "[]",
      ) as CartItem[];
      const validItems = Array.isArray(stored)
        ? stored.filter(
            (item) =>
              item &&
              typeof item.variantId === "number" &&
              typeof item.quantity === "number",
          )
        : [];
      setItems(validItems);
    } catch {
      setItems([]);
      window.localStorage.removeItem("arudhra-cart");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(loadCart, 0);
    window.addEventListener("cart-updated", loadCart);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("cart-updated", loadCart);
    };
  }, []);

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <Link
        aria-label={`Cart, ${itemCount} items`}
        href="/cart"
        className="relative text-xl"
      >
        🛒
        {itemCount > 0 && (
          <span className="absolute -right-3 -top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
            {itemCount}
          </span>
        )}
    </Link>
  );
}
