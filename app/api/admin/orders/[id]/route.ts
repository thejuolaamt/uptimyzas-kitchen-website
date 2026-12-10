import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { requireAdmin } from "@/lib/admin-auth";
import { UUID_RE } from "@/lib/orders";

const ALLOWED: Record<string, string[]> = {
  awaiting_payment: ["cancelled"],
  received: ["cooking", "cancelled"],
  cooking: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
};

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return fail(gate.error, gate.status);

  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return fail("Order not found.", 404);

  let body: { status?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  const to = typeof body.status === "string" ? body.status : "";

  const db = getAdminClient();
  const { data: order } = await db
    .from("online_orders")
    .select("status, payment_status")
    .eq("id", id)
    .maybeSingle();
  if (!order) return fail("Order not found.", 404);

  if (!(ALLOWED[order.status] ?? []).includes(to)) {
    return fail("That change is not allowed.", 409);
  }
  if (order.payment_status !== "paid" && to !== "cancelled") {
    return fail("This order has not been paid.", 409);
  }

  const { data: updated, error } = await db
    .from("online_orders")
    .update({ status: to, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", order.status)
    .select("id");

  if (error) return fail("Could not update the order.", 500);
  if (!updated || updated.length === 0) {
    return fail("Someone just changed this order. Refreshing.", 409);
  }
  return NextResponse.json({ ok: true });
}