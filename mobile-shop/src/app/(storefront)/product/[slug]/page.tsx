import { Suspense } from "react";
import { ProductDetails } from "@/components/product/product-details";

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <main className="product-page"><div className="product-container" role="status">Loading product…</div></main>
      }
    >
      <ProductDetails />
    </Suspense>
  );
}
