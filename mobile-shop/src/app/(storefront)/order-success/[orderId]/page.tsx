"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  order_number: string;
  payment_status: string;
  total_amount: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function OrderSuccessContent() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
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
          .select("order_number, payment_status, total_amount")
          .eq("order_id", orderId)
          .maybeSingle();
        if (stopped) return;
        if (error) {
          console.error("Unable to check order payment status:", error);
        } else if (data) {
          const currentOrder = data as unknown as Order;
          setOrder(currentOrder);
          if (currentOrder.payment_status === "paid") {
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
  }, [orderId]);

  const paid = order?.payment_status === "paid";

  return (
    <main className="mx-auto min-h-[65vh] w-full max-w-5xl px-4 py-6">
      <section className="mx-auto mt-8 w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 text-center shadow-sm">
        {paid ? (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl font-bold text-green-700">
              ✓
            </div>
            <h1 className="mt-4 text-2xl font-black">Order placed</h1>
            <p className="mt-3 text-slate-600">Order number: {order.order_number}</p>
            <p className="mt-1 text-slate-600">
              Total: ₹{Number(order.total_amount).toLocaleString("en-IN")}
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-black">Confirming your payment...</h1>
            <p className="mt-3 text-sm text-slate-600">
              {timedOut
                ? "Your payment is still being confirmed. Please check again shortly."
                : "Please wait while we confirm your order."}
            </p>
            {order && <p className="mt-2 text-sm text-slate-500">Order number: {order.order_number}</p>}
          </>
        )}
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-[#C3440A] px-6 py-3 font-bold text-white"
        >
          Continue shopping
        </Link>
      </section>
    </main>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-[65vh] w-full max-w-5xl px-4 py-6">
          <p className="text-slate-600">Confirming your payment...</p>
        </main>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
