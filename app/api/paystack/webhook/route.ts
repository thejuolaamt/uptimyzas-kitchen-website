import { NextResponse } from "next/server";
import { validSignature, settleByReference } from "@/lib/paystack";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-paystack-signature"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }
  try {
    const event = JSON.parse(raw);
    if (event.event === "charge.success" && event.data?.reference) {
      await settleByReference(String(event.data.reference), {
        amount: Number(event.data.amount),
        currency: String(event.data.currency),
        status: String(event.data.status),
      });
    }
  } catch {
    // Non-200 makes Paystack retry later
    return new NextResponse("Error", { status: 500 });
  }
  return new NextResponse("ok", { status: 200 });
}