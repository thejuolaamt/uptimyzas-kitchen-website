"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatNaira, useCart } from "@/lib/cart";

type Line = { id: string; name: string; unit_price: number; qty: number };
type Order = {
  order_number: number;
  status: string;
  payment_status: string;
  fulfilment: string;
  items: Line[];
  total: number;
  customer_name: string;
  created_at: string;
};

const STEPS = [
  { key: "received", label: "Order received" },
  { key: "cooking", label: "Cooking" },
  { key: "ready", label: "Ready for pickup" },
  { key: "completed", label: "Collected" },
];

const MESSAGES: Record<string, string> = {
  awaiting_payment: "We'll start cooking as soon as your payment is confirmed.",
  received: "We've got your order. The kitchen will start soon.",
  cooking: "Your food is on the stove.",
  ready: "Your food is ready. Please come and pick it up.",
  completed: "Enjoy your meal!",
  cancelled: "This order was cancelled. Please contact us if this is a mistake.",
};

export default function TrackPage() {
  const { token } = useParams<{ token: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [paying, setPaying] = useState(false);
  const { clear } = useCart();

  // Empty the cart only after this order is confirmed as paid
  useEffect(() => {
    if (order?.payment_status !== "paid") return;
    try {
      if (localStorage.getItem("uk-last-order") !== token) return;
      localStorage.removeItem("uk-last-order");
    } catch {}
    clear();
  }, [order?.payment_status, token, clear]);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (res.status === 404) {
          if (!stop) setState("missing");
          return;
        }
        if (res.ok) {
          const data: Order = await res.json();
          if (stop) return;
          setOrder(data);
          setState("ok");
          if (data.status === "completed" || data.status === "cancelled") return;
        }
      } catch {}
      if (!stop) timer = setTimeout(load, 8000);
    }

    load();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [token]);

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("reference");
    if (!ref) return;
    fetch("/api/pay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, reference: ref }),
    })
      .then(() => fetch(`/api/orders/${token}`, { cache: "no-store" }))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setOrder(d);
          setState("ok");
        }
      })
      .catch(() => {});
  }, [token]);

  async function payNow() {
    setPaying(true);
    try {
      const r = await fetch("/api/pay/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) {
        window.location.href = d.url;
        return;
      }
    } catch {}
    setPaying(false);
  }

  if (state === "loading") {
    return <div className="max-w-xl mx-auto px-4 py-20 text-center text-[#666666]">Loading your order...</div>;
  }

  if (state === "missing" || !order) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#2C2C2C]">Order not found</h1>
        <p className="mt-3 text-[#666666]">Check the link you were given, or contact us and we&apos;ll help.</p>
        <Link href="/contact" className="inline-block mt-6 text-[#8B0000] font-medium hover:underline">
          Contact us
        </Link>
      </section>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.key === order.status);
  const cancelled = order.status === "cancelled";
  const waiting = order.status === "awaiting_payment";

  return (
    <section className="max-w-xl mx-auto px-4 py-10 lg:py-14">
      <p className="text-sm text-[#666666]">Order</p>
      <h1 className="text-3xl md:text-4xl font-bold text-[#2C2C2C]">#{order.order_number}</h1>

      <div
        className={`mt-6 rounded-2xl p-5 ${
          cancelled ? "bg-red-50 border border-red-200" : waiting ? "bg-[#FFF8E1] border border-[#F4D03F]" : "bg-[#F9F9F9] border border-gray-200"
        }`}
        aria-live="polite"
      >
        <p className="font-bold text-[#2C2C2C]">
          {cancelled ? "Cancelled" : waiting ? "Waiting for payment" : STEPS[Math.max(stepIndex, 0)].label}
        </p>
        <p className="mt-1 text-sm text-[#666666]">{MESSAGES[order.status] ?? ""}</p>
        {waiting && (
          <button
            type="button"
            onClick={payNow}
            disabled={paying}
            className="mt-4 w-full bg-[#8B0000] text-white font-medium py-3.5 rounded-full hover:bg-[#6B0000] transition-colors disabled:opacity-60"
          >
            {paying ? "Opening payment..." : `Pay ${formatNaira(Number(order.total))} now`}
          </button>
        )}

        {!cancelled && !waiting && (
          <ol className="mt-5 flex gap-1.5" aria-label="Order progress">
            {STEPS.map((s, i) => (
              <li key={s.key} className="flex-1">
                <span className={`block h-1.5 rounded-full ${i <= stepIndex ? "bg-[#8B0000]" : "bg-gray-200"}`} />
                <span className={`mt-1.5 block text-xs ${i <= stepIndex ? "text-[#2C2C2C] font-medium" : "text-[#666666]"}`}>
                  {s.label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-[#2C2C2C]">Your items</h2>
        <ul className="mt-3 divide-y divide-gray-100">
          {order.items.map((i) => (
            <li key={i.id} className="py-3 flex justify-between gap-3 text-sm">
              <span className="text-[#2C2C2C]">
                {i.qty} &times; {i.name}
              </span>
              <span className="text-[#666666] whitespace-nowrap">{formatNaira(i.unit_price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between font-bold text-[#2C2C2C]">
          <span>Total</span>
          <span>{formatNaira(Number(order.total))}</span>
        </div>
      </div>

      <p className="mt-6 text-sm text-[#666666]">
        Save this page&apos;s link to check on your order anytime. It updates by itself.
      </p>
      <Link href="/menu" className="inline-block mt-4 text-[#8B0000] font-medium hover:underline">
        &larr; Back to the menu
      </Link>
    </section>
  );
}