import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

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
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
  }
  if (
    !isRecord(body) ||
    typeof body.razorpay_order_id !== "string" ||
    typeof body.razorpay_payment_id !== "string" ||
    typeof body.razorpay_signature !== "string"
  ) {
    return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
  }

  const orderId = body.razorpay_order_id;
  const paymentId = body.razorpay_payment_id;
  const signature = body.razorpay_signature;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    console.error("Razorpay payment verification is not configured.");
    return NextResponse.json({ error: "Unable to verify payment." }, { status: 500 });
  }
  const expected = createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  if (!signaturesMatch(expected, signature)) {
    return NextResponse.json({ error: "Payment verification failed." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      if (authError) {
        console.error("Unable to identify payment verification user:", authError);
      }
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("order_id")
      .eq("razorpay_order_id", orderId)
      .maybeSingle();
    if (orderError) {
      console.error("Unable to verify payment order ownership:", orderError);
      return NextResponse.json({ error: "Unable to verify payment." }, { status: 500 });
    }
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const admin = createAdminClient();
    const { error: paymentError } = await admin.rpc("mark_order_paid", {
      p_razorpay_order_id: orderId,
      p_razorpay_payment_id: paymentId,
      p_method: null,
    });
    if (paymentError) {
      console.error("Unable to mark verified payment as paid:", paymentError);
      return NextResponse.json({ error: "Unable to confirm payment." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unable to verify Razorpay payment:", error);
    return NextResponse.json({ error: "Unable to verify payment." }, { status: 500 });
  }
}
