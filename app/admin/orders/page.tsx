"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { formatNaira } from "@/lib/cart";

type Line = { id: string; name: string; unit_price: number; qty: number };
type Order = {
  id: string;
  order_number: number;
  customer_name: string;
  phone: string;
  fulfilment: string;
  notes: string | null;
  items: Line[];
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
};

const NEXT: Record<string, { label: string; to: string }> = {
  received: { label: "Start cooking", to: "cooking" },
  cooking: { label: "Mark ready", to: "ready" },
  ready: { label: "Handed over", to: "completed" },
};

const COLUMNS = [
  { key: "received", title: "New" },
  { key: "cooking", title: "Cooking" },
  { key: "ready", title: "Ready" },
];

function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)}h ${m % 60}m ago`;
}

export default function KitchenBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<"" | "signin" | "forbidden" | "network">("");
  const [loaded, setLoaded] = useState(false);
  const [sound, setSound] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  const soundRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const seen = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  function beep() {
    const ctx = ctxRef.current;
    if (!ctx) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = 880;
      g.gain.value = 0.2;
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.15);
    });
  }

  function toggleSound() {
    if (!sound) {
      ctxRef.current = ctxRef.current ?? new AudioContext();
      ctxRef.current.resume();
      soundRef.current = true;
      setSound(true);
      beep();
    } else {
      soundRef.current = false;
      setSound(false);
    }
  }

  const token = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? "";
  }, []);

  const load = useCallback(async () => {
    const t = await token();
    if (!t) {
      setError("signin");
      setLoaded(true);
      return;
    }
    try {
      const res = await fetch("/api/admin/orders", {
        headers: { Authorization: `Bearer ${t}` },
        cache: "no-store",
      });
      if (res.status === 401) setError("signin");
      else if (res.status === 403) setError("forbidden");
      else if (res.ok) {
        const d = await res.json();
        const list: Order[] = d.orders;
        const fresh = list.filter((o) => o.status === "received" && !seen.current.has(o.id));
        if (!firstLoad.current && fresh.length > 0 && soundRef.current) beep();
        list
          .filter((o) => o.status !== "awaiting_payment" && o.status !== "cancelled")
          .forEach((o) => seen.current.add(o.id));
        firstLoad.current = false;
        setOrders(list);
        setError("");
      } else setError("network");
    } catch {
      setError("network");
    }
    setLoaded(true);
  }, [token]);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 6000);
    return () => clearInterval(timer);
  }, [load]);

  async function setStatus(o: Order, to: string) {
    if (to === "cancelled" && !window.confirm(`Cancel order #${o.order_number}?`)) return;
    setBusyId(o.id);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/orders/${o.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
        body: JSON.stringify({ status: to }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setMessage(d.error || "Could not update the order.");
      }
    } catch {
      setMessage("Network problem. Try again.");
    }
    setBusyId("");
    load();
  }

  function renderCard(o: Order) {
    const next = NEXT[o.status];
    const open = o.status !== "completed" && o.status !== "cancelled";
    return (
      <li key={o.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-bold text-[#2C2C2C]">#{o.order_number}</span>
          <span className="text-xs text-[#666666]">{ago(o.created_at)}</span>
        </div>
        <p className="mt-1 text-sm text-[#2C2C2C]">
          {o.customer_name} &middot;{" "}
          <a href={`tel:${o.phone}`} className="text-[#8B0000] underline">
            {o.phone}
          </a>
        </p>
        <ul className="mt-3 space-y-1 text-sm text-[#2C2C2C]">
          {o.items.map((i) => (
            <li key={i.id}>
              <span className="font-bold">{i.qty} &times;</span> {i.name}
            </li>
          ))}
        </ul>
        {o.notes && (
          <p className="mt-3 rounded-lg bg-[#FFF8E1] border border-[#F4D03F] px-3 py-2 text-sm text-[#2C2C2C]">
            Note: {o.notes}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-[#666666]">{o.fulfilment === "pickup" ? "Pickup" : "Delivery"}</span>
          <span className="font-bold text-[#2C2C2C]">{formatNaira(Number(o.total))}</span>
        </div>
        {open && (
          <div className="mt-3 flex gap-2">
            {next && (
              <button
                type="button"
                disabled={busyId === o.id}
                onClick={() => setStatus(o, next.to)}
                className="flex-1 min-h-[48px] rounded-full bg-[#8B0000] text-white font-medium hover:bg-[#6B0000] transition-colors disabled:opacity-60"
              >
                {next.label}
              </button>
            )}
            <button
              type="button"
              disabled={busyId === o.id}
              onClick={() => setStatus(o, "cancelled")}
              className="min-h-[48px] px-4 rounded-full border border-gray-300 text-sm text-[#666666] hover:bg-gray-50 disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        )}
      </li>
    );
  }

  if (!loaded) {
    return <div className="max-w-xl mx-auto px-4 py-20 text-center text-[#666666]">Loading...</div>;
  }

  if (error === "signin" || error === "forbidden") {
    return (
      <section className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#2C2C2C]">Kitchen board</h1>
        <p className="mt-3 text-[#666666]">
          {error === "signin"
            ? "Please sign in with the kitchen account to see orders."
            : "This account isn't allowed to see orders. Sign in with the kitchen account."}
        </p>
        <Link
          href="/auth/login"
          className="inline-block mt-6 bg-[#8B0000] text-white font-medium px-8 py-3.5 rounded-full hover:bg-[#6B0000] transition-colors"
        >
          Sign in
        </Link>
      </section>
    );
  }

  const paid = orders.filter((o) => o.payment_status === "paid");
  const unpaid = orders.filter((o) => o.status === "awaiting_payment");
  const done = orders.filter((o) => o.status === "completed" || o.status === "cancelled");

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[#2C2C2C]">Kitchen board</h1>
          <p className="text-sm text-[#666666]">
            {error === "network" ? "Connection problem, retrying..." : "Live. Refreshes every 6 seconds."}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={sound}
          className={`min-h-[44px] px-5 rounded-full text-sm font-medium border transition-colors ${
            sound ? "bg-[#8B0000] text-white border-[#8B0000]" : "bg-white text-[#2C2C2C] border-gray-300"
          }`}
        >
          {sound ? "Sound on" : "Turn sound on"}
        </button>
      </div>

      {message && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {message}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = paid
            .filter((o) => o.status === col.key)
            .sort((a, b) => a.created_at.localeCompare(b.created_at));
          return (
            <div key={col.key}>
              <h2 className="mb-3 font-bold text-[#2C2C2C]">
                {col.title} <span className="text-[#666666] font-normal">({list.length})</span>
              </h2>
              {list.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-[#666666]">
                  Nothing here
                </p>
              ) : (
                <ul className="space-y-4">{list.map(renderCard)}</ul>
              )}
            </div>
          );
        })}
      </div>

      <details className="mt-10 rounded-2xl border border-gray-200 p-4">
        <summary className="cursor-pointer font-medium text-[#2C2C2C]">
          Waiting for payment ({unpaid.length})
        </summary>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{unpaid.map(renderCard)}</ul>
      </details>

      <details className="mt-4 rounded-2xl border border-gray-200 p-4">
        <summary className="cursor-pointer font-medium text-[#2C2C2C]">
          Completed or cancelled, last 48 hours ({done.length})
        </summary>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{done.map(renderCard)}</ul>
      </details>
    </section>
  );
}