import { Suspense } from "react";
import { ProductDetails } from "@/components/product-details";

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">Loading product...</main>
      }
    >
      <ProductDetails />
    </Suspense>
  );
}
