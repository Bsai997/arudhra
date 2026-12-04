import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function signaturesMatch(expected: string, received: string) {
  if (!/^[\da-f]{64}$/i.test(received)) return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  if (!signaturesMatch(expected, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.event !== "string") {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (body.event !== "payment.captured" && body.event !== "payment.failed") {
    return NextResponse.json({ ok: true });
  }

  const payload = isRecord(body.payload) ? body.payload : null;
  const payment = payload && isRecord(payload.payment) ? payload.payment : null;
  const entity = payment && isRecord(payment.entity) ? payment.entity : null;
  if (
    !entity ||
    typeof entity.order_id !== "string" ||
    typeof entity.id !== "string"
  ) {
    return NextResponse.json({ error: "Invalid payment event." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    if (body.event === "payment.captured") {
      const method = typeof entity.method === "string" ? entity.method : null;
      const { error } = await admin.rpc("mark_order_paid", {
        p_razorpay_order_id: entity.order_id,
        p_razorpay_payment_id: entity.id,
        p_method: method,
      });
      if (error) {
        console.error("Unable to mark webhook payment as paid:", error);
        return NextResponse.json({ error: "Unable to process payment event." }, { status: 500 });
      }
    } else {
      const { error: orderError } = await admin
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("razorpay_order_id", entity.order_id)
        .eq("payment_status", "pending");
      if (orderError) {
        console.error("Unable to update failed payment order:", orderError);
        return NextResponse.json({ error: "Unable to process payment event." }, { status: 500 });
      }

      const { error: paymentError } = await admin
        .from("payments")
        .update({ payment_status: "Failed" })
        .eq("razorpay_order_id", entity.order_id)
        .eq("payment_status", "Pending");
      if (paymentError) {
        console.error("Unable to update failed payment record:", paymentError);
        return NextResponse.json({ error: "Unable to process payment event." }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to process Razorpay webhook:", error);
    return NextResponse.json({ error: "Unable to process payment event." }, { status: 500 });
  }
}
