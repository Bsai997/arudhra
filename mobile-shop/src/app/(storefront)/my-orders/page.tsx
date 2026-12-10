"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type OrderItem = {
  order_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  variant_details: unknown;
  product_variants: { image_url: string | null }[];
};

type Order = {
  order_id: number;
  order_number: string;
  order_status: string;
  payment_status: string;
  total_amount: number;
  created_at: string | null;
  order_items: OrderItem[];
};

function variantDescription(details: unknown) {
  if (typeof details !== "object" || details === null || Array.isArray(details)) {
    return "";
  }
  const variant = details as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof variant.ram_gb === "number") parts.push(`${variant.ram_gb} GB RAM`);
  if (typeof variant.storage_gb === "number") {
    parts.push(`${variant.storage_gb} GB storage`);
  }
  if (typeof variant.color === "string") parts.push(variant.color);
  return parts.join(" · ");
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

const trackingStages = [
  "Pending",
  "Packed",
  "Shipping",
  "Out for delivery",
  "Delivered",
];

function trackingStep(status: string) {
  switch (status.toLowerCase()) {
    case "pending":
    case "confirmed":
      return 0;
    case "processing":
      return 1;
    case "shipped":
      return 2;
    case "out_for_delivery":
      return 3;
    case "delivered":
      return 4;
    default:
      return 0;
  }
}

function OrderTimeline({ status }: { status: string }) {
  if (status.toLowerCase() === "cancelled") {
    return (
      <p className="border-t border-slate-200 px-4 py-3 text-sm font-semibold text-red-700">
        This order was cancelled.
      </p>
    );
  }

  const activeStep = trackingStep(status);
  return (
    <section
      aria-label={`Delivery progress: ${trackingStages[activeStep]}`}
      className="border-t border-slate-200 px-3 py-4 sm:px-5"
    >
      <h3 className="mb-4 text-sm font-bold">Order tracking</h3>
      <ol className="grid grid-cols-5">
        {trackingStages.map((stage, index) => {
          const completed = index < activeStep;
          const active = index === activeStep;
          return (
            <li
              key={stage}
              className="relative flex flex-col items-center text-center"
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-1/2 top-3 h-0.5 ${
                    index <= activeStep ? "bg-green-600" : "bg-slate-200"
                  }`}
                />
              )}
              {index < trackingStages.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 right-0 top-3 h-0.5 ${
                    index < activeStep ? "bg-green-600" : "bg-slate-200"
                  }`}
                />
              )}
              <span
                aria-current={active ? "step" : undefined}
                className={`relative z-10 grid size-6 place-items-center rounded-full text-[10px] font-bold text-white sm:size-7 sm:text-xs ${
                  completed
                    ? "bg-green-600"
                    : active
                      ? "bg-[#F26921] ring-4 ring-orange-100"
                      : "bg-slate-300"
                }`}
              >
                {completed ? "✓" : index + 1}
              </span>
              <span
                className={`mt-2 max-w-full text-[9px] leading-tight sm:text-xs ${
                  completed || active
                    ? "font-semibold text-slate-800"
                    : "text-slate-400"
                }`}
              >
                {stage}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError && authError.name !== "AuthSessionMissingError") {
        console.error("Unable to identify user for orders:", authError);
        setErrorMessage("Unable to check your sign-in status. Please refresh and try again.");
        setLoading(false);
        return;
      }
      if (!auth.user) {
        setSignedIn(false);
        setLoading(false);
        return;
      }

      const { data: orderRows, error: ordersError } = await supabase
        .from("orders")
        .select(
          "order_id, order_number, order_status, payment_status, total_amount, created_at",
        )
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (ordersError) {
        console.error("Unable to load user orders:", ordersError);
        setErrorMessage("Unable to load your orders. Please try again.");
        setLoading(false);
        return;
      }

      const userOrders = (orderRows ?? []) as Array<Omit<Order, "order_items">>;
      if (userOrders.length === 0) {
        setOrders([]);
        setLoading(false);
        return;
      }

      const { data: itemRows, error: itemsError } = await supabase
        .from("order_items")
        .select("order_id, product_name, sku, quantity, unit_price, line_total, variant_details, product_variants(image_url)")
        .in("order_id", userOrders.map((order) => order.order_id));
      if (!active) return;
      if (itemsError) {
        console.error("Unable to load order items:", itemsError);
        setErrorMessage("Unable to load order details. Please try again.");
        setLoading(false);
        return;
      }

      const itemsByOrder = new Map<number, OrderItem[]>();
      for (const item of (itemRows ?? []) as OrderItem[]) {
        const orderItems = itemsByOrder.get(item.order_id) ?? [];
        orderItems.push(item);
        itemsByOrder.set(item.order_id, orderItems);
      }

      setOrders(
        userOrders.map((order) => ({
          ...order,
          order_items: itemsByOrder.get(order.order_id) ?? [],
        })),
      );
      setLoading(false);
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-stone-950">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="mb-5 text-3xl font-bold tracking-tight">My Orders</h1>

        {loading ? (
          <p className="rounded bg-white p-6 text-slate-600">Loading your orders...</p>
        ) : errorMessage ? (
          <p role="alert" className="rounded bg-white p-6 text-red-700">
            {errorMessage}
          </p>
        ) : !signedIn ? (
          <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <h2 className="text-xl font-bold">Sign in to view your orders</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your order history is available after you sign in.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block rounded-full bg-[#F26921] px-6 py-3 font-bold text-white"
            >
              Sign in
            </Link>
          </section>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-orange-50 text-orange-800">
              <svg aria-hidden="true" width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="m3 7 9-4 9 4v10l-9 4-9-4zm0 0 9 4 9-4m-9 4v10m-4-16 9 4" /></svg>
            </div>
            <h2 className="text-xl font-bold">No orders yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your completed and current orders will appear here.
            </p>
            <Link href="/#brand-mobiles" className="mt-5 inline-flex rounded-full bg-[#F26921] px-6 py-3 font-semibold text-white hover:bg-[#DE5E1C]">
              Start shopping
            </Link>
          </section>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order.order_id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-[#fffaf5] p-4">
                  <div>
                    <h2 className="font-bold">{order.order_number}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {order.created_at
                        ? new Date(order.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Date unavailable"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold capitalize">
                    <span className="rounded-full bg-orange-50 px-2 py-1 text-orange-800">
                      {statusLabel(order.order_status)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">
                      Payment: {statusLabel(order.payment_status)}
                    </span>
                  </div>
                </header>

                <div className="divide-y divide-slate-100 px-4">
                  {order.order_items.map((item, index) => (
                    <div
                      key={`${item.sku}-${index}`}
                      className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 py-4 sm:grid-cols-[88px_minmax(0,1fr)_auto]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.product_variants[0]?.image_url || "/phone-placeholder.svg"}
                        alt={item.product_name}
                        className="size-16 rounded-xl bg-[#fdf1e9] object-contain p-1 sm:size-[88px]"
                        loading="lazy"
                      />
                      <div>
                        <h3 className="font-semibold">{item.product_name}</h3>
                        {variantDescription(item.variant_details) && (
                          <p className="mt-1 text-sm text-slate-500">
                            {variantDescription(item.variant_details)}
                          </p>
                        )}
                        <p className="mt-1 text-sm text-slate-500">
                          Qty {item.quantity} · ₹{Number(item.unit_price).toLocaleString("en-IN")} each
                        </p>
                      </div>
                      <p className="col-start-2 font-bold sm:col-start-auto">
                        ₹{Number(item.line_total).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>

                <OrderTimeline status={order.order_status} />

                <footer className="flex justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="font-semibold">Order total</span>
                  <span className="font-black">
                    ₹{Number(order.total_amount).toLocaleString("en-IN")}
                  </span>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
