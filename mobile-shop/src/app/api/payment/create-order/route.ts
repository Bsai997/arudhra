import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getRazorpayClient } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type AddressRow = {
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
};

type ProductVariantRow = {
  variant_id: number;
  sku: string;
  ram_gb: number;
  storage_gb: number;
  color: string;
  price: number;
  stock_quantity: number;
  is_active: boolean | null;
  products: {
    product_name: string;
    brands: { brand_name: string };
  };
};

type OrderItemInsert = {
  variant_id: number;
  product_name: string;
  variant_details: { ram_gb: number; storage_gb: number; color: string };
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function cancelOrder(orderId: number) {
  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("orders")
      .update({
        order_status: "cancelled",
        cancelled_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);
    if (error) {
      console.error("Unable to cancel incomplete payment order:", error);
    }
  } catch (error) {
    console.error("Unable to cancel incomplete payment order:", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (!auth.user) {
      if (authError) {
        console.error("Unable to identify checkout user:", authError);
      }
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    }
    if (authError) {
      console.error("Unable to identify checkout user:", authError);
      return NextResponse.json({ error: "Unable to verify your account." }, { status: 500 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (!isRecord(body) || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
    }
    if (!Number.isSafeInteger(body.addressId) || Number(body.addressId) < 1) {
      return NextResponse.json({ error: "Invalid delivery address." }, { status: 400 });
    }

    const requestedItems = new Map<number, number>();
    for (const rawItem of body.items) {
      if (
        !isRecord(rawItem) ||
        !Number.isSafeInteger(rawItem.variantId) ||
        Number(rawItem.variantId) < 1 ||
        !Number.isSafeInteger(rawItem.quantity) ||
        Number(rawItem.quantity) < 1
      ) {
        return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
      }
      const variantId = Number(rawItem.variantId);
      const quantity = (requestedItems.get(variantId) ?? 0) + Number(rawItem.quantity);
      if (!Number.isSafeInteger(quantity)) {
        return NextResponse.json({ error: "Invalid order quantity." }, { status: 400 });
      }
      requestedItems.set(variantId, quantity);
    }

    const { data: addressData, error: addressError } = await supabase
      .from("addresses")
      .select(
        "address_id, recipient_name, phone, address_line1, address_line2, landmark, city, state, postal_code, country",
      )
      .eq("address_id", Number(body.addressId))
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (addressError) {
      console.error("Unable to load checkout address:", addressError);
      return NextResponse.json({ error: "Unable to verify the delivery address." }, { status: 500 });
    }
    if (!addressData) {
      return NextResponse.json({ error: "Delivery address not found." }, { status: 400 });
    }
    const address = addressData as unknown as AddressRow;

    const admin = createAdminClient();
    const variantIds = Array.from(requestedItems.keys());
    const { data: variantData, error: variantError } = await admin
      .from("product_variants")
      .select(
        "variant_id, sku, ram_gb, storage_gb, color, price, stock_quantity, is_active, products(product_name, brands(brand_name))",
      )
      .in("variant_id", variantIds);
    if (variantError) {
      console.error("Unable to load payment variants:", variantError);
      return NextResponse.json({ error: "Unable to validate your order." }, { status: 500 });
    }

    const variants = (variantData ?? []) as unknown as ProductVariantRow[];
    const variantById = new Map(variants.map((variant) => [variant.variant_id, variant]));
    let subtotalPaise = 0;
    const orderItems: OrderItemInsert[] = [];
    for (const [variantId, quantity] of requestedItems) {
      const variant = variantById.get(variantId);
      if (!variant || variant.is_active === false) {
        return NextResponse.json({ error: "A selected product is unavailable." }, { status: 400 });
      }
      if (variant.stock_quantity < quantity) {
        return NextResponse.json({ error: "A selected product has insufficient stock." }, { status: 400 });
      }
      const price = Number(variant.price);
      const unitPricePaise = Math.round(price * 100);
      const lineTotalPaise = unitPricePaise * quantity;
      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isSafeInteger(lineTotalPaise) ||
        !Number.isSafeInteger(subtotalPaise + lineTotalPaise)
      ) {
        return NextResponse.json({ error: "Unable to calculate the order total." }, { status: 400 });
      }
      subtotalPaise += lineTotalPaise;
      orderItems.push({
        variant_id: variant.variant_id,
        product_name: `${variant.products.brands.brand_name} ${variant.products.product_name}`,
        variant_details: {
          ram_gb: variant.ram_gb,
          storage_gb: variant.storage_gb,
          color: variant.color,
        },
        sku: variant.sku,
        quantity,
        unit_price: unitPricePaise / 100,
        line_total: lineTotalPaise / 100,
      });
    }

    const amount = subtotalPaise;
    if (amount <= 0) {
      return NextResponse.json({ error: "Order total must be greater than zero." }, { status: 400 });
    }
    const subtotal = subtotalPaise / 100;
    const orderNumber = `ARU-${Date.now()}-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const razorpayOrder = await getRazorpayClient().orders.create({
      amount,
      currency: "INR",
      receipt: orderNumber,
      notes: { order_number: orderNumber },
    });

    const { data: orderData, error: orderError } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: auth.user.id,
        subtotal,
        shipping_fee: 0,
        discount_amount: 0,
        total_amount: subtotal,
        razorpay_order_id: razorpayOrder.id,
      })
      .select("order_id")
      .single();
    if (orderError || !orderData) {
      console.error("Unable to create payment order record:", orderError);
      return NextResponse.json({ error: "Unable to create your order." }, { status: 500 });
    }
    const orderId = Number(
      (orderData as unknown as { order_id: number | string }).order_id,
    );

    try {
      const { error: itemsError } = await admin
        .from("order_items")
        .insert(orderItems.map((item) => ({ ...item, order_id: orderId })));
      if (itemsError) throw itemsError;

      const { error: addressInsertError } = await admin.from("order_addresses").insert({
        order_id: orderId,
        address_type: "shipping",
        recipient_name: address.recipient_name,
        phone: address.phone,
        address_line1: address.address_line1,
        address_line2: address.address_line2,
        landmark: address.landmark,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country,
      });
      if (addressInsertError) throw addressInsertError;

      const { error: paymentError } = await admin.from("payments").insert({
        order_id: orderId,
        payment_method: "Razorpay",
        amount: subtotal,
        payment_status: "Pending",
        razorpay_order_id: razorpayOrder.id,
      });
      if (paymentError) throw paymentError;
    } catch (error) {
      console.error("Unable to save payment order details:", error);
      await cancelOrder(orderId);
      return NextResponse.json({ error: "Unable to create your order." }, { status: 500 });
    }

    return NextResponse.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount,
      orderId,
    });
  } catch (error) {
    console.error("Unable to create Razorpay order:", error);
    return NextResponse.json({ error: "Unable to start payment. Please try again." }, { status: 500 });
  }
}
