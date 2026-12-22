"use client";

import Link from "next/link";
import { CustomerFlowHeader, ShippingTimeline } from "@/components/shared/customer-flow";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  order_number: string;
  payment_status: string;
  order_status: string | null;
  total_amount: number;
};

type ShippingAddress = {
  recipient_name: string;
  address_line1: string;
  address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function OrderSuccessContent() {
  const { orderId } = useParams<{ orderId: string }>();
  return <OrderDetails key={orderId} orderId={orderId} />;
}

function OrderDetails({ orderId }: { orderId: string }) {
  const validOrderId = /^\d+$/.test(orderId) && Number.isSafeInteger(Number(orderId)) && Number(orderId) > 0;
  const [address, setAddress] = useState<ShippingAddress | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!validOrderId) return;
    let stopped = false;
    let timeout: number | undefined;
    let attempts = 0;
    const supabase = createClient();

    async function clearPurchasedCart() {
      const { data: orderItems, error: orderItemsError } = await supabase
        .from("order_items")
        .select("variant_id")
        .eq("order_id", orderId);
      if (orderItemsError) {
        console.error("Unable to load purchased items for cart cleanup:", orderItemsError);
        return;
      }

      const variantIds = new Set(
        (orderItems ?? [])
          .map((item) => Number(item.variant_id))
          .filter((variantId) => Number.isSafeInteger(variantId)),
      );
      if (variantIds.size === 0) return;

      try {
        const stored: unknown = JSON.parse(
          window.localStorage.getItem("arudhra-cart") ?? "[]",
        );
        if (Array.isArray(stored)) {
          const remaining = stored.filter((item) => {
            if (!isRecord(item) || !("variantId" in item)) return true;
            return (
              typeof item.variantId !== "number" || !variantIds.has(item.variantId)
            );
          });
          window.localStorage.setItem("arudhra-cart", JSON.stringify(remaining));
          window.dispatchEvent(new CustomEvent("cart-updated"));
        }
      } catch (error) {
        console.error("Unable to clear purchased items from local cart:", error);
      }

      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error("Unable to identify user for cart cleanup:", authError);
        return;
      }
      if (!auth.user) return;

      const { data: cart, error: cartError } = await supabase
        .from("carts")
        .select("cart_id")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (cartError) {
        console.error("Unable to find user cart for cleanup:", cartError);
        return;
      }
      if (!cart) return;

      const { error: deleteError } = await supabase
        .from("cart_items")
        .delete()
        .eq("cart_id", cart.cart_id)
        .in("variant_id", Array.from(variantIds));
      if (deleteError) {
        console.error("Unable to remove purchased items from database cart:", deleteError);
      }
    }

    async function pollOrder() {
      if (stopped) return;
      attempts += 1;
      try {
        const { data, error } = await supabase
          .from("orders")
          .select("order_number, payment_status, order_status, total_amount")
          .eq("order_id", orderId)
          .maybeSingle();
        if (stopped) return;
        if (error) {
          console.error("Unable to check order payment status:", error);
        } else if (data) {
          const currentOrder = data as unknown as Order;
          setOrder(currentOrder);
          if (currentOrder.payment_status === "paid") {
            void supabase.from("order_addresses")
              .select("recipient_name, address_line1, address_line2, landmark, city, state, postal_code")
              .eq("order_id", orderId)
              .eq("address_type", "shipping")
              .maybeSingle()
              .then(({ data: shippingAddress }) => {
                if (!stopped && shippingAddress) setAddress(shippingAddress as ShippingAddress);
              });
            await clearPurchasedCart();
            return;
          }
        }
      } catch (error) {
        console.error("Unable to check order payment status:", error);
      }

      if (stopped) return;
      if (attempts >= 10) {
        setTimedOut(true);
      } else {
        timeout = window.setTimeout(pollOrder, 2000);
      }
    }

    void pollOrder();
    return () => {
      stopped = true;
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [orderId, validOrderId]);

  const paid = order?.payment_status.toLowerCase() === "paid";
  const cancelled = ["cancelled", "canceled"].includes(order?.order_status?.toLowerCase() ?? "");
  const failed = ["failed", "cancelled", "canceled"].includes(order?.payment_status.toLowerCase() ?? "");
  const confirmed = paid && !cancelled;
  const title = confirmed ? "Order Placed!" : cancelled ? "Order cancelled" : failed ? "Payment unsuccessful"
    : !validOrderId || (timedOut && !order) ? "Order unavailable" : "Confirming your payment…";

  return (
    <div className="flow-stack">
      {confirmed && (
        <section className="flow-card">
          <h2>Delivery information</h2>
          {address ? (
            <address className="mt-2 text-sm not-italic text-stone-700">
              <strong>{address.recipient_name}</strong><br />
              {[address.address_line1, address.address_line2, address.landmark].filter(Boolean).join(", ")}<br />
              {address.city}, {address.state} · {address.postal_code}
            </address>
          ) : <p className="mt-2 text-sm text-stone-600">Delivery address details are currently unavailable.</p>}
        </section>
      )}
      <section className="flow-card flow-success-card" data-paid={confirmed} aria-live="polite">
        <h1>{title}</h1>
        {confirmed && <p className="mt-2 font-semibold text-stone-700">Thanks for Supporting Arudhra Mobiles</p>}
        {order && <p className="mt-3 text-sm text-stone-700">Order number: {order.order_number}</p>}
        {confirmed && <p className="mt-1 text-sm text-stone-700">Total paid: ₹{Number(order.total_amount).toLocaleString("en-IN")}</p>}
        {!confirmed && !failed && !cancelled && (
          <p className="mt-2 text-sm text-stone-600">
            {!validOrderId || (timedOut && !order)
              ? "Check My Orders to find orders associated with your account."
              : timedOut ? "Payment is still being confirmed. Check My Orders again shortly." : "Please wait while we confirm your order."}
          </p>
        )}
      </section>
      {confirmed && <ShippingTimeline status={order.order_status ?? undefined} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href="/" className="flow-button">Continue Shopping</Link>
        <Link href="/my-orders" className="flow-button flow-button-secondary">My Orders</Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <main className="flow-purchase">
      <CustomerFlowHeader title="Support Arudra" backHref="/my-orders" />
      <div className="flow-purchase-content flow-success">
        <Suspense fallback={<p role="status" className="flow-card">Confirming your payment…</p>}>
          <OrderSuccessContent />
        </Suspense>
      </div>
    </main>
  );
}
