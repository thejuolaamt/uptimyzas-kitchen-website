"use client";

import { useCart } from "@/lib/cart";

export default function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
      className="relative w-11 h-11 rounded-full bg-[#2C2C2C] text-white flex items-center justify-center hover:bg-black transition-colors flex-shrink-0"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 7h14l-1.5 12h-11z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      {count > 0 && (
        <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#F4D03F] text-[#2C2C2C] text-xs font-bold flex items-center justify-center">
          {count}
        </span>
      )}
    </button>
  );
}