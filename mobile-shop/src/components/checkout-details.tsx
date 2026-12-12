"use client";

import Link from "next/link";
import Script from "next/script";
import { ShippingTimeline } from "@/components/customer-flow";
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

const checkoutCurrency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const formatPrice = (value: number) => checkoutCurrency.format(value);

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

  const returnParams = new URLSearchParams(searchParams.toString());
  if (returnParams.has("variant") && items.length === 1) {
    returnParams.set("quantity", String(items[0].quantity));
  }
  const returnQuery = returnParams.toString();
  const returnTo = returnQuery ? "/checkout?" + returnQuery : "/checkout";
  const addressHref = "/profile?" + new URLSearchParams({ returnTo }).toString() + "#shipping-address";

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

  if (loading) return <p className="flow-card" role="status">Loading checkout…</p>;

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onError={() => {
          setPaymentMessage("Unable to load secure checkout. Please refresh and try again.");
        }}
      />
      <div className="flow-checkout-grid">
        <div className="flow-stack">
          <section className="flow-card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="checkout-address-title">Delivery address</h2>
              <Link href={addressHref} className="text-sm font-bold text-orange-900 underline underline-offset-4">
                {selectedAddress ? "Manage addresses" : "Add address"}
              </Link>
            </div>
            {selectedAddress ? (
              <div role="radiogroup" aria-labelledby="checkout-address-title" className="mt-3 grid gap-2">
                {addresses.map((address) => (
                  <label key={address.address_id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${address.address_id === selectedAddressId ? "border-orange-600 bg-orange-50" : "border-stone-200"}`}>
                    <input type="radio" name="address" checked={address.address_id === selectedAddressId}
                      onChange={() => setSelectedAddressId(address.address_id)} className="mt-1 accent-orange-700" />
                    <div className="min-w-0">
                      <strong>{address.recipient_name}</strong>
                      {address.is_default && <span className="ml-2 text-xs text-stone-600">Default</span>}
                      <p className="mt-1">{[address.address_line1, address.address_line2, address.landmark].filter(Boolean).join(", ")}</p>
                      <p>{address.city}, {address.state} · {address.postal_code}</p>
                      <p>{address.phone}</p>
                    </div>
                  </label>
                ))}
              </div>
            ) : <p className="mt-2 text-sm text-stone-600">No saved address found.</p>}
            <p className="mt-3 text-sm text-stone-600">An estimated delivery date is currently unavailable.</p>
          </section>

          <ShippingTimeline preview />

          <section className="flow-card">
            <h2>Order summary</h2>
            {items.length === 0 ? <p className="mt-2 text-sm text-stone-600">No items found.</p> : items.map((item) => (
              <article key={item.variantId} className="flow-order-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt="" />
                <div className="min-w-0">
                  <h3 className="font-bold">{item.productName}</h3>
                  <p className="mt-1 text-sm text-stone-600">{item.ramGb} GB RAM · {item.storageGb} GB</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">Quantity</span>
                    <button type="button" onClick={() => updateQuantity(item.variantId, -1)}
                      className="size-11 rounded-full border border-stone-300 hover:bg-orange-50" aria-label="Decrease quantity">−</button>
                    <span className="min-w-5 text-center font-bold">{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.variantId, 1)}
                      className="size-11 rounded-full border border-stone-300 hover:bg-orange-50" aria-label="Increase quantity">+</button>
                  </div>
                </div>
                <p className="flow-order-price">{formatPrice(item.price * item.quantity)}</p>
              </article>
            ))}
          </section>
        </div>

        <section className="flow-card">
          <h2>Payment Details</h2>
          <p className="mt-2 text-sm text-stone-600">Choose from the available payment methods in Razorpay.</p>
          <dl className="mt-4 grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-2 text-sm">
            <dt>Items subtotal</dt><dd className="text-right tabular-nums">{formatPrice(subtotal)}</dd>
            <dt className="border-t border-stone-200 pt-3 font-bold">Estimated payable</dt>
            <dd className="border-t border-stone-200 pt-3 text-right text-xl font-bold tabular-nums">{formatPrice(subtotal)}</dd>
          </dl>
          <p className="mt-2 text-xs text-stone-600">The server confirms the final payable amount before payment.</p>
          {loadMessage && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{loadMessage}</p>}
          {paymentMessage && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{paymentMessage}</p>}
          <button type="button" disabled={!selectedAddress || items.length === 0 || paying}
            onClick={handlePay} className="flow-button mt-4 w-full">
            {paying ? "Processing…" : "Proceed to Payment"}
          </button>
          {!paying && !selectedAddress && <p className="mt-2 text-xs text-stone-600">Add a delivery address to continue.</p>}
          {!paying && selectedAddress && items.length === 0 && <p className="mt-2 text-xs text-stone-600">Add an item to continue.</p>}
        </section>
      </div>
    </>
  );
}
