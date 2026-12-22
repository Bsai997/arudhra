"use client";

import { useEffect, useState } from "react";
import type { Brand } from "../home/all-mobiles";
import { MobileCatalog, useMobileProducts } from "./mobile-catalog";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";

const emptyCatalog: Brand[] = [];

export function AllMobilesCatalogStatus({ failed = false }: { failed?: boolean }) {
  return <>
    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">All Mobiles</h1>
    {failed
      ? <p role="alert" className="mt-4">Unable to load All Mobiles. Refresh to try again.</p>
      : <p role="status" className="mt-4">Loading mobiles…</p>}
  </>;
}

export function AllMobilesPageCatalog() {
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [failed, setFailed] = useState(false);
  const products = useMobileProducts(brands ?? emptyCatalog);

  useEffect(() => {
    let mounted = true;
    loadStorefrontCatalog().then((catalog) => {
      if (mounted) setBrands(catalog);
    }).catch(() => {
      if (mounted) setFailed(true);
    });
    return () => { mounted = false; };
  }, []);

  if (!brands) return <AllMobilesCatalogStatus failed={failed} />;
  return <MobileCatalog brands={brands} products={products} grid />;
}
