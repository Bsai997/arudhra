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
        className="relative grid size-9 shrink-0 place-items-center rounded-full text-neutral-800 transition-colors hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-orange-700"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <path d="M2 3h3l2.4 11h11.7l2-7H6" />
          <circle cx="9" cy="19" r="1" />
          <circle cx="18" cy="19" r="1" />
        </svg>
        {itemCount > 0 && (
          <span aria-hidden="true" className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C3440A] px-1 text-[10px] font-bold text-white ring-1 ring-white">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        )}
    </Link>
  );
}
