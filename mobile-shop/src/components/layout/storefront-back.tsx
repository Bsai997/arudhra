"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type HistoryNavigation = {
  currentEntry: { index: number } | null;
  entries(): { index: number; url?: string }[];
};

export function StorefrontBack({ fallbackHref, className = "storefront-back" }: { fallbackHref?: string; className?: string } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  if (pathname === "/") return null;

  const confirmation = pathname.startsWith("/order-success/");
  const checkout = pathname === "/checkout";
  const fallback = fallbackHref ?? (confirmation ? "/my-orders" : checkout ? "/cart" : pathname === "/search" ? "/"
    : pathname === "/top-discounts" ? "/#top-discounts" : "/#brand-mobiles");

  return (
    <Link href={fallback} replace className={className} aria-label="Back" title="Back"
      onClick={(event) => {
        if (confirmation || checkout || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const navigation = (window as Window & { navigation?: HistoryNavigation }).navigation;
        const index = navigation?.currentEntry?.index;
        if (index == null || index < 1) return;
        const previous = navigation?.entries().find((entry) => entry.index === index - 1);
        if (!previous?.url) return;
        const url = new URL(previous.url);
        if (url.origin !== window.location.origin || !/^\/(?:$|(?:cart|my-orders|profile|search|top-discounts|all-mobiles)\/?$|product\/[^/]+\/?$)/.test(url.pathname)) return;
        event.preventDefault();
        router.back();
      }}>
      <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
    </Link>
  );
}
