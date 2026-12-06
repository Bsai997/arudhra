import { Suspense } from "react";
import { CheckoutDetails } from "@/components/checkout-details";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">Loading checkout...</main>
      }
    >
      <CheckoutDetails />
    </Suspense>
  );
}
