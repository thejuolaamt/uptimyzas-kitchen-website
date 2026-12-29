"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, formatNaira } from "@/lib/cart";

export default function CheckoutPage() {
  const { items, subtotal } = useCart();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);

    // If the customer presses Back from Paystack, unlock the page again
    function onShow(e: PageTransitionEvent) {
      if (e.persisted) setBusy(false);
    }
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          notes,
          email,
          fulfilment: "pickup",
          items: items.map((i) => ({ id: i.id, qty: i.qty })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      try {
        localStorage.setItem("uk-last-order", data.token);
      } catch {}
      const pay = await fetch("/api/pay/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.token, email }),
      });
      const payData = await pay.json().catch(() => ({}));
      if (pay.ok && payData.url) {
        window.location.href = payData.url;
        return;
      }
      router.push(`/track/${data.token}`);
    } catch {
      setError("Network problem. Please check your connection and try again.");
      setBusy(false);
    }
  }

  if (!mounted) {
    return <div className="min-h-[60vh]" />;
  }

  if (items.length === 0) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#2C2C2C]">Your cart is empty</h1>
        <p className="mt-3 text-[#666666]">Add something from the menu to get started.</p>
        <Link
          href="/menu"
          className="inline-block mt-6 bg-[#8B0000] text-white font-medium px-8 py-3.5 rounded-full hover:bg-[#6B0000] transition-colors"
        >
          Browse the menu
        </Link>
      </section>
    );
  }

  const input =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-base text-[#2C2C2C] focus:outline-none focus:ring-2 focus:ring-[#8B0000]/40 focus:border-[#8B0000]";

  return (
    <section className="max-w-5xl mx-auto px-4 py-10 lg:py-14">
      {busy && (
        <div
          role="status"
          className="fixed inset-0 z-[150] bg-white flex flex-col items-center justify-center px-6 text-center"
        >
          <span className="h-10 w-10 rounded-full border-4 border-gray-200 border-t-[#8B0000] animate-spin" />
          <p className="mt-5 text-lg font-bold text-[#2C2C2C]">Taking you to secure payment...</p>
          <p className="mt-1 text-sm text-[#666666]">Please keep this page open.</p>
        </div>
      )}

      <h1 className="text-3xl md:text-4xl font-bold text-[#2C2C2C]">Checkout</h1>

      <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-8 items-start">
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-[#2C2C2C] mb-1.5">
              Your name
            </label>
            <input
              id="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={input}
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-[#2C2C2C] mb-1.5">
              Phone number
            </label>
            <input
              id="phone"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="08012345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={input}
            />
            <p className="mt-1.5 text-xs text-[#666666]">We only use this to reach you about your order.</p>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#2C2C2C] mb-1.5">
              Email (we send your order updates here)
            </label>
            <input
              id="email"
              type="email" required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
            />
          </div>

          <div className="rounded-xl bg-[#F9F9F9] border border-gray-200 p-4 text-sm text-[#2C2C2C]">
            <p className="font-medium">Pickup</p>
            <p className="mt-1 text-[#666666]">
              Beside Eric photoshop, opposite Adeyemi Federal University, Ondo City. Delivery is coming soon.
            </p>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-[#2C2C2C] mb-1.5">
              Notes for the kitchen (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={input}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#8B0000] text-white font-medium py-4 rounded-full text-base hover:bg-[#6B0000] transition-colors disabled:opacity-60"
          >
            {busy ? "Placing your order..." : `Pay ${formatNaira(subtotal)}`}
          </button>
          <p className="text-xs text-center text-[#666666]">You will pay securely on Paystack.</p>
        </form>

        <aside className="rounded-2xl border border-gray-200 p-5 lg:sticky lg:top-24">
          <h2 className="font-bold text-[#2C2C2C]">Your order</h2>
          <ul className="mt-3 divide-y divide-gray-100">
            {items.map((i) => (
              <li key={i.id} className="py-3 flex justify-between gap-3 text-sm">
                <span className="text-[#2C2C2C]">
                  {i.qty} &times; {i.name}
                </span>
                <span className="text-[#666666] whitespace-nowrap">{formatNaira(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between font-bold text-[#2C2C2C]">
            <span>Total</span>
            <span>{formatNaira(subtotal)}</span>
          </div>
          <p className="mt-2 text-xs text-[#666666]">Final prices are confirmed by the kitchen&apos;s menu when you place the order.</p>
          <Link href="/menu" className="mt-3 inline-block text-sm text-[#8B0000] hover:underline">
            &larr; Edit items
          </Link>
        </aside>
      </div>
    </section>
  );
}