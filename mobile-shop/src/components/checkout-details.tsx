"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  order_id: string;
  prefill: { name: string; contact: string };
  theme: { color: string };
  modal: { ondismiss: () => void };
  handler: (response: RazorpayPaymentResponse) => void | Promise<void>;
};

type RazorpayCheckout = {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: { error?: { description?: string } }) => void,
  ) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckout;
  }
}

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
  const [paying, setPaying] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [loadMessage, setLoadMessage] = useState("");

  useEffect(() => {
    async function loadCheckout() {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) {
        router.replace("/?signin=1");
        return;
      }

      let loadErrorMessage = "";
      const { data: addressRows, error: addressError } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", auth.session.user.id)
        .order("is_default", { ascending: false });
      if (addressError) {
        console.error("Unable to load checkout addresses:", addressError);
        loadErrorMessage = "Unable to load your saved addresses. Please refresh and try again.";
      }
      const savedAddresses = (addressRows as Address[]) ?? [];
      setAddresses(savedAddresses);
      setSelectedAddressId(
        savedAddresses.find((address) => address.is_default)?.address_id ??
          savedAddresses[0]?.address_id ??
          null,
      );

      if (searchParams.get("mode") === "cart") {
        let localItems: CheckoutItem[] = [];
        try {
          const stored = JSON.parse(
            window.localStorage.getItem("arudhra-cart") ?? "[]",
          ) as Array<CheckoutItem>;
          localItems = Array.isArray(stored) ? stored : [];
        } catch {
          loadErrorMessage =
            "Unable to load your cart. Please return to the cart and try again.";
        }

        const { data: cart, error: cartError } = await supabase
          .from("carts")
          .select("cart_id")
          .eq("user_id", auth.session.user.id)
          .maybeSingle();
        const databaseItems: CheckoutItem[] = [];
        if (cartError) {
          console.error("Unable to load checkout cart:", cartError);
          loadErrorMessage = "Unable to load your saved cart. Please refresh and try again.";
        } else if (cart) {
          const { data: cartRows, error: cartItemsError } = await supabase
            .from("cart_items")
            .select(`
              variant_id,
              quantity,
              product_variants (
                price,
                ram_gb,
                storage_gb,
                image_url,
                products (
                  product_name,
                  brands (brand_name)
                )
              )
            `)
            .eq("cart_id", cart.cart_id);

          if (cartItemsError) {
            console.error("Unable to load checkout cart items:", cartItemsError);
            loadErrorMessage =
              "Unable to load your saved cart. Please refresh and try again.";
          } else {
            for (const row of cartRows ?? []) {
              const variant = row.product_variants as unknown as {
                price: number;
                ram_gb: number;
                storage_gb: number;
                image_url: string | null;
                products: {
                  product_name: string;
                  brands: { brand_name: string };
                };
              };
              databaseItems.push({
                variantId: row.variant_id,
                productName: variant.products.product_name,
                brandName: variant.products.brands.brand_name,
                imageUrl: variant.image_url ?? "/phone-placeholder.svg",
                ramGb: variant.ram_gb,
                storageGb: variant.storage_gb,
                price: variant.price,
                quantity: row.quantity,
              });
            }
          }
        }

        const mergedItems = new Map<number, CheckoutItem>();
        for (const item of localItems) mergedItems.set(item.variantId, item);
        for (const item of databaseItems) {
          const localItem = mergedItems.get(item.variantId);
          mergedItems.set(item.variantId, {
            ...item,
            quantity: localItem
              ? Math.max(localItem.quantity, item.quantity)
              : item.quantity,
          });
        }
        setItems(Array.from(mergedItems.values()));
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
      if (loadErrorMessage) setLoadMessage(loadErrorMessage);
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

  async function handlePay() {
    if (!selectedAddress || items.length === 0 || paying) return;

    setPaying(true);
    setPaymentMessage("");
    try {
      const createOrderResponse = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          addressId: selectedAddress.address_id,
        }),
      });
      const createOrderResult = (await createOrderResponse.json()) as {
        keyId?: string;
        razorpayOrderId?: string;
        amount?: number;
        orderId?: number;
        error?: string;
      };
      if (!createOrderResponse.ok) {
        throw new Error(createOrderResult.error || "Unable to start payment.");
      }
      if (
        !createOrderResult.keyId ||
        !createOrderResult.razorpayOrderId ||
        typeof createOrderResult.amount !== "number" ||
        typeof createOrderResult.orderId !== "number"
      ) {
        throw new Error("Unable to start payment. Please try again.");
      }
      if (!window.Razorpay) {
        throw new Error("Secure checkout is still loading. Please try again.");
      }

      const checkout = new window.Razorpay({
        key: createOrderResult.keyId,
        amount: createOrderResult.amount,
        currency: "INR",
        name: "Arudhra Mobiles",
        order_id: createOrderResult.razorpayOrderId,
        prefill: {
          name: selectedAddress.recipient_name,
          contact: selectedAddress.phone,
        },
        theme: { color: "#F26921" },
        modal: {
          ondismiss: () => setPaying(false),
        },
        handler: async (paymentResponse) => {
          try {
            const verifyResponse = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(paymentResponse),
            });
            if (!verifyResponse.ok) {
              window.alert(
                "Your payment may still be processing. We’re checking your order status now.",
              );
            }
          } catch {
            window.alert(
              "Your payment may still be processing. We’re checking your order status now.",
            );
          }
          router.replace(`/order-success/${createOrderResult.orderId}`);
        },
      });
      checkout.on("payment.failed", (paymentFailure) => {
        setPaymentMessage(
          paymentFailure.error?.description ||
            "Payment could not be completed. Please try again.",
        );
        setPaying(false);
      });
      checkout.open();
    } catch (error) {
      setPaymentMessage(
        error instanceof Error ? error.message : "Unable to start payment. Please try again.",
      );
      setPaying(false);
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-slate-100 p-8">Loading checkout...</main>;
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onError={() => {
          setPaymentMessage("Unable to load secure checkout. Please refresh and try again.");
        }}
      />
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
          <p className="mt-2 text-sm text-slate-600">
            Pay securely with UPI, cards, netbanking or wallets
          </p>
          {loadMessage && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {loadMessage}
            </p>
          )}
          {paymentMessage && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {paymentMessage}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Amount</p>
              <p className="text-2xl font-black">₹{subtotal.toLocaleString("en-IN")}</p>
            </div>
            <button
              type="button"
              disabled={!selectedAddress || items.length === 0 || paying}
              onClick={handlePay}
              className="rounded bg-[#F26921] px-8 py-4 font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {paying ? "Processing..." : "Pay Now"}
            </button>
          </div>
          {!paying && !selectedAddress && (
            <p className="mt-3 text-right text-xs text-slate-500">
              Add a delivery address to continue.
            </p>
          )}
          {!paying && selectedAddress && items.length === 0 && (
            <p className="mt-3 text-right text-xs text-slate-500">
              Your cart is empty. Add an item before continuing.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
