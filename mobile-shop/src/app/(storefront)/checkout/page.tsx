import { Suspense } from "react";
import { CheckoutDetails } from "@/components/checkout/checkout-details";
import { CustomerFlowHeader } from "@/components/shared/customer-flow";

export default function CheckoutPage() {
  return (
    <main className="flow-purchase">
      <CustomerFlowHeader title="Support Arudra" backHref="/cart" />
      <div className="flow-purchase-content">
        <h1 className="mb-4">Checkout</h1>
        <Suspense fallback={<p className="flow-card" role="status">Loading checkout…</p>}>
          <CheckoutDetails />
        </Suspense>
      </div>
    </main>
  );
}
