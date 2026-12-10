import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { UUID_RE } from "@/lib/orders";
import { paystack } from "@/lib/paystack";

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  let body: { token?: unknown; email?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  const token = typeof body.token === "string" ? body.token : "";
  if (!UUID_RE.test(token)) return fail("Order not found.", 404);

  const db = getAdminClient();
  const { data: order } = await db
    .from("online_orders")
    .select("id, order_number, phone, total, status, payment_status")
    .eq("public_token", token)
    .maybeSingle();

  if (!order) return fail("Order not found.", 404);
  if (order.payment_status === "paid") return fail("This order is already paid.", 409);
  if (order.status === "cancelled") return fail("This order was cancelled.", 409);

  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
    ? rawEmail
    : `${order.phone}@customers.uptimyzaskitchen.com`;

  const reference = `UK${order.order_number}-${Date.now().toString(36)}`;
  const origin = new URL(req.url).origin;

  try {
    const res = await paystack<{ authorization_url: string }>("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email,
        amount: Math.round(Number(order.total) * 100),
        currency: "NGN",
        reference,
        callback_url: `${origin}/track/${token}`,
        metadata: { order_number: order.order_number },
      }),
    });
    if (!res.status || !res.data?.authorization_url) {
      return fail("Could not start payment. Please try again.", 502);
    }
    const { error } = await db
      .from("online_orders")
      .update({ payment_reference: reference, updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) return fail("Could not start payment. Please try again.", 500);
    return NextResponse.json({ url: res.data.authorization_url });
  } catch {
    return fail("Could not reach the payment service. Please try again.", 502);
  }
}