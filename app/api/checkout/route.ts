import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import {
  DELIVERY_ENABLED,
  DELIVERY_FEE,
  normalizeNigerianPhone,
} from "@/lib/orders";

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid request.");
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) return bad("Please enter your name.");

  const phone =
    typeof body.phone === "string" ? normalizeNigerianPhone(body.phone) : null;
  if (!phone) return bad("Please enter a valid Nigerian phone number.");

  const fulfilment = body.fulfilment === "delivery" ? "delivery" : "pickup";
  if (fulfilment === "delivery" && !DELIVERY_ENABLED) {
    return bad("Delivery is not available yet. Please choose pickup.");
  }
  const address =
    typeof body.address === "string" ? body.address.trim().slice(0, 200) : "";
  if (fulfilment === "delivery" && address.length < 5) {
    return bad("Please enter your delivery address.");
  }
  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 300) : "";

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return bad("Please enter a valid email address.");
  }

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
    return bad("Your cart is empty.");
  }
  const wanted = new Map<string, number>();
  for (const raw of body.items) {
    const it = raw as { id?: unknown; qty?: unknown };
    if (
      typeof it.id !== "string" ||
      typeof it.qty !== "number" ||
      !Number.isInteger(it.qty) ||
      it.qty < 1 ||
      it.qty > 20
    ) {
      return bad("Invalid cart item.");
    }
    wanted.set(it.id, Math.min((wanted.get(it.id) ?? 0) + it.qty, 20));
  }

  const db = getAdminClient();

  // Prices come from the database, never from the browser.
  const { data: menu, error: menuErr } = await db
    .from("menu_items")
    .select("id, name, price, available")
    .in("id", [...wanted.keys()]);
  if (menuErr || !menu) return bad("Could not load the menu. Please try again.", 500);

  const lines: { id: string; name: string; unit_price: number; qty: number }[] = [];
  for (const [id, qty] of wanted) {
    const m = menu.find((x) => x.id === id);
    if (!m || !m.available) {
      return bad("An item in your cart is no longer available. Please review your cart.", 409);
    }
    lines.push({ id, name: String(m.name), unit_price: Number(m.price), qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.qty, 0);
  const delivery_fee = fulfilment === "delivery" ? DELIVERY_FEE : 0;
  const total = subtotal + delivery_fee;
  if (!Number.isFinite(total) || total <= 0) return bad("Invalid order total.");

  const { data: order, error } = await db
    .from("online_orders")
    .insert({
      customer_name: name,
      phone,
      fulfilment,
      delivery_address: fulfilment === "delivery" ? address : null,
      notes: notes || null,
      customer_email: email,
      items: lines,
      subtotal,
      delivery_fee,
      total,
    })
    .select("order_number, public_token")
    .single();

  if (error || !order) return bad("Could not place your order. Please try again.", 500);

  return NextResponse.json({
    orderNumber: order.order_number,
    token: order.public_token,
    total,
  });
}