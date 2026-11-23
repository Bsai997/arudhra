"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Address = {
  address_id: number;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean | null;
};

type CheckoutItem = {
  variantId: number;
  productName: string;
  brandName: string;
  imageUrl: string;
  ramGb: number;
  storageGb: number;
  price: number;
  quantity: number;
};

export function CheckoutDetails() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState("UPI");

  useEffect(() => {
    async function loadCheckout() {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) {
        router.replace("/?signin=1");
        return;
      }

      const { data: addressRows } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", auth.session.user.id)
        .order("is_default", { ascending: false });
      const savedAddresses = (addressRows as Address[]) ?? [];
      setAddresses(savedAddresses);
      setSelectedAddressId(
        savedAddresses.find((address) => address.is_default)?.address_id ??
          savedAddresses[0]?.address_id ??
          null,
      );

      if (searchParams.get("mode") === "cart") {
        try {
          const stored = JSON.parse(
            window.localStorage.getItem("arudhra-cart") ?? "[]",
          ) as Array<CheckoutItem>;
          setItems(Array.isArray(stored) ? stored : []);
        } catch {
          setItems([]);
        }
      } else {
        const variantId = Number(searchParams.get("variant"));
        const quantity = Math.max(1, Number(searchParams.get("quantity") || 1));
        if (variantId) {
          const { data: variant } = await supabase
            .from("product_variants")
            .select(`
              variant_id,
              ram_gb,
              storage_gb,
              price,
              image_url,
              products (
                product_name,
                brands (brand_name)
              )
            `)
            .eq("variant_id", variantId)
            .maybeSingle();

          if (variant) {
            const row = variant as unknown as {
              variant_id: number;
              ram_gb: number;
              storage_gb: number;
              price: number;
              image_url: string | null;
              products: {
                product_name: string;
                brands: { brand_name: string };
              };
            };
            setItems([
              {
                variantId: row.variant_id,
                productName: row.products.product_name,
                brandName: row.products.brands.brand_name,
                imageUrl: row.image_url ?? "/phone-placeholder.svg",
                ramGb: row.ram_gb,
                storageGb: row.storage_gb,
                price: row.price,
                quantity,
              },
            ]);
          }
        }
      }
      setLoading(false);
    }

    loadCheckout();
  }, [router, searchParams]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const selectedAddress = addresses.find(
    (address) => address.address_id === selectedAddressId,
  );

  function updateQuantity(variantId: number, change: number) {
    setItems((current) =>
      current
        .map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: Math.max(1, item.quantity + change) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  if (loading) {
    return <main className="min-h-screen bg-slate-100 p-8">Loading checkout...</main>;
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-black">Arudhra Mobiles</Link>
          <span className="text-sm font-bold text-slate-500">Secure Checkout</span>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6">
        <section className="mb-4 rounded bg-white shadow-sm">
          <h2 className="border-b border-slate-200 p-5 text-lg font-bold">Order Summary</h2>
          {items.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No items found.</p>
          ) : (
            items.map((item) => (
              <article
                key={item.variantId}
                className="grid gap-4 border-b border-slate-200 p-5 sm:grid-cols-[140px_1fr_auto]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt={item.productName} className="h-32 w-full object-contain" />
                <div>
                  <h3 className="font-bold">{item.brandName} {item.productName}</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    {item.ramGb} GB RAM · {item.storageGb} GB
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="text-sm font-bold">Quantity</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, -1)}
                      className="h-8 w-8 rounded-full border border-slate-300"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, 1)}
                      className="h-8 w-8 rounded-full border border-slate-300"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-green-700">Expected delivery in 2–5 days</p>
                </div>
                <p className="text-xl font-black">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </p>
              </article>
            ))
          )}
        </section>

        {!selectedAddress && (
          <section className="mb-4 rounded bg-white p-5 shadow-sm">
            <h1 className="text-lg font-bold">Delivery Address</h1>
            <p className="mt-2 text-sm text-slate-500">No saved address found.</p>
            <Link href="/profile" className="mt-4 inline-block rounded bg-orange-500 px-5 py-3 font-bold text-white">
              Add Address
            </Link>
          </section>
        )}

        {selectedAddress && (
          <section className="mb-4 rounded bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-lg font-bold">Delivery Address</h1>
                {addresses.map((address) => (
                  <label
                    key={address.address_id}
                    className={`mt-3 flex cursor-pointer gap-3 rounded border p-4 ${
                      address.address_id === selectedAddressId
                        ? "border-orange-500"
                        : "border-slate-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={address.address_id === selectedAddressId}
                      onChange={() => setSelectedAddressId(address.address_id)}
                    />
                    <div className="text-sm">
                      <strong>{address.recipient_name}</strong>
                      {address.is_default && (
                        <span className="ml-2 rounded bg-slate-100 px-2 py-1 text-xs">DEFAULT</span>
                      )}
                      <p className="mt-2">
                        {address.address_line1}
                        {address.address_line2 ? `, ${address.address_line2}` : ""}
                      </p>
                      <p>
                        {address.landmark ? `${address.landmark}, ` : ""}
                        {address.city}, {address.state} - {address.postal_code}
                      </p>
                      <p className="mt-1">{address.phone}</p>
                    </div>
                  </label>
                ))}
              </div>
              <Link href="/profile" className="text-sm font-bold text-blue-600">
                Manage
              </Link>
            </div>
          </section>
        )}

        <section className="rounded bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Payment Method</h2>
          <div className="mt-3 space-y-2">
            {["UPI", "Google Pay", "PhonePe", "Paytm"].map((method) => (
              <label
                key={method}
                className={`flex cursor-pointer items-center gap-3 rounded border p-4 ${
                  paymentMethod === method ? "border-orange-500" : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === method}
                  onChange={() => setPaymentMethod(method)}
                />
                <span className="font-bold">{method}</span>
              </label>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-5">
            <div>
              <p className="text-sm text-slate-500">Total Amount</p>
              <p className="text-2xl font-black">₹{subtotal.toLocaleString("en-IN")}</p>
            </div>
            <button
              type="button"
              disabled={!selectedAddress || items.length === 0}
              onClick={() => router.push("/payment")}
              className="rounded bg-orange-600 px-8 py-4 font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Proceed to Pay
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
