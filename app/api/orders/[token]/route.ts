import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { UUID_RE } from "@/lib/orders";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!UUID_RE.test(token)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const { data, error } = await getAdminClient()
    .from("online_orders")
    .select(
      "order_number, status, payment_status, fulfilment, items, total, customer_name, created_at"
    )
    .eq("public_token", token)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}