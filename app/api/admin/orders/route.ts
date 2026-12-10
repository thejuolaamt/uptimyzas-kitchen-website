import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const since = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const { data, error } = await getAdminClient()
    .from("online_orders")
    .select(
      "id, order_number, customer_name, phone, fulfilment, notes, items, total, status, payment_status, created_at"
    )
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(150);

  if (error) return NextResponse.json({ error: "Could not load orders." }, { status: 500 });
  return NextResponse.json({ orders: data }, { headers: { "Cache-Control": "no-store" } });
}