import { createHmac, timingSafeEqual } from "crypto";
import { getAdminClient } from "./supabase-admin";
import { notifyPaid } from "./notify";

const API = "https://api.paystack.co";

function secret() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k) throw new Error("Missing PAYSTACK_SECRET_KEY");
  return k;
}

export async function paystack<T>(
  path: string,
  init: { method?: string; body?: string } = {}
) {
  const res = await fetch(API + path, {
    method: init.method ?? "GET",
    body: init.body,
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  return (await res.json()) as { status: boolean; message: string; data: T };
}

export function validSignature(raw: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", secret()).update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Marks the order paid ONLY if Paystack's data matches the order exactly.
export async function settleByReference(
  reference: string,
  paid: { amount: number; currency: string; status: string }
): Promise<boolean> {
  if (paid.status !== "success" || paid.currency !== "NGN") return false;

  const db = getAdminClient();
  const { data: order, error: findErr } = await db
    .from("online_orders")
    .select("id, total, status, payment_status")
    .eq("payment_reference", reference)
    .maybeSingle();
  if (findErr) throw findErr;
  if (!order) return false;
  if (paid.amount !== Math.round(Number(order.total) * 100)) return false;
  if (order.payment_status === "paid") return true;

  const { data: changed, error } = await db
    .from("online_orders")
    .update({
      payment_status: "paid",
      status: order.status === "awaiting_payment" ? "received" : order.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .neq("payment_status", "paid")
    .select("id");
  if (error) throw error;
  if (changed && changed.length > 0) await notifyPaid(order.id);
  return true;
}