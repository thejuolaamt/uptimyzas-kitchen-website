"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCart, formatNaira } from "@/lib/cart";

export default function CartDrawer() {
  const { items, subtotal, open, setOpen, setQty, remove } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, setOpen]);

  if (!open) return null;

  const message =
    "Hello, I'd like to order:\n" +
    items.map((i) => `- ${i.qty} x ${i.name} (${formatNaira(i.price * i.qty)})`).join("\n") +
    `\nTotal: ${formatNaira(subtotal)}`;
  const waHref = "https://wa.me/2348155423980?text=" + encodeURIComponent(message);

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Your cart">
      <button
        type="button"
        aria-label="Close cart"
        className="absolute inset-0 bg-black/40"
        onClick={() => setOpen(false)}
      />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 h-16 border-b border-gray-100">
          <h2 className="text-lg font-bold text-[#2C2C2C]">Your order</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close cart"
            className="w-11 h-11 rounded-full text-2xl text-[#666666] hover:bg-gray-100"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-[#666666]">Your cart is empty.</p>
              <Link
                href="/menu"
                onClick={() => setOpen(false)}
                className="inline-block mt-4 bg-[#8B0000] text-white font-medium px-6 py-3 rounded-full hover:bg-[#6B0000] transition-colors"
              >
                Browse the menu
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((i) => (
                <li key={i.id} className="py-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#2C2C2C] truncate">{i.name}</p>
                    <p className="text-sm text-[#666666]">
                      {formatNaira(i.price)} each &middot; {formatNaira(i.price * i.qty)}
                    </p>
                    <button
                      type="button"
                      onClick={() => remove(i.id)}
                      className="mt-1 text-xs text-[#8B0000] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="flex items-center rounded-full border border-gray-200">
                    <button
                      type="button"
                      aria-label={`Remove one ${i.name}`}
                      onClick={() => setQty(i.id, i.qty - 1)}
                      className="w-10 h-10 rounded-full text-lg hover:bg-gray-100"
                    >
                      &minus;
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{i.qty}</span>
                    <button
                      type="button"
                      aria-label={`Add one more ${i.name}`}
                      onClick={() => setQty(i.id, i.qty + 1)}
                      className="w-10 h-10 rounded-full text-lg hover:bg-gray-100"
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-4 space-y-3">
            <div className="flex items-center justify-between text-lg font-bold text-[#2C2C2C]">
              <span>Subtotal</span>
              <span>{formatNaira(subtotal)}</span>
            </div>
            <button
              type="button"
              disabled
              className="w-full bg-[#8B0000] text-white font-medium py-3.5 rounded-full opacity-50 cursor-not-allowed"
            >
              Pay online (coming soon)
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center border border-[#25D366] text-[#1a8f47] font-medium py-3 rounded-full hover:bg-[#25D366]/10 transition-colors"
            >
              Send this order on WhatsApp
            </a>
          </div>
        )}
      </aside>
    </div>
  );
}