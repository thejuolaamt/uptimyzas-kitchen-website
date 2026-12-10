import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { UUID_RE } from "@/lib/orders";
import { paystack, settleByReference } from "@/lib/paystack";

export async function POST(req: Request) {
  let body: { token?: unknown; reference?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ paid: false }, { status: 400 });
  }
  const token = typeof body.token === "string" ? body.token : "";
  const reference = typeof body.reference === "string" ? body.reference : "";
  if (!UUID_RE.test(token) || !reference) {
    return NextResponse.json({ paid: false }, { status: 400 });
  }

  const { data: order } = await getAdminClient()
    .from("online_orders")
    .select("payment_status, payment_reference")
    .eq("public_token", token)
    .maybeSingle();

  if (!order) return NextResponse.json({ paid: false }, { status: 404 });
  if (order.payment_status === "paid") return NextResponse.json({ paid: true });
  if (order.payment_reference !== reference) return NextResponse.json({ paid: false });

  try {
    const res = await paystack<{ status: string; amount: number; currency: string }>(
      `/transaction/verify/${encodeURIComponent(reference)}`
    );
    const ok = res.status && res.data ? await settleByReference(reference, res.data) : false;
    return NextResponse.json({ paid: ok });
  } catch {
    return NextResponse.json({ paid: false }, { status: 502 });
  }
}