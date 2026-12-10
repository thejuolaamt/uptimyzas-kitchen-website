"use client";

import { useCart, type CartInput } from "@/lib/cart";

export default function AddToCartButton({ item }: { item: CartInput }) {
  const { items, add, setQty } = useCart();
  const inCart = items.find((i) => i.id === item.id);

  if (!inCart) {
    return (
      <button
        type="button"
        onClick={() => add(item)}
        className="block w-full text-center bg-[#8B0000] text-white font-medium text-sm px-4 py-3 rounded-full hover:bg-[#6B0000] transition-colors"
      >
        Add to cart
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-full border border-[#8B0000] p-1">
      <button
        type="button"
        aria-label={`Remove one ${item.name}`}
        onClick={() => setQty(item.id, inCart.qty - 1)}
        className="w-11 h-11 rounded-full text-xl text-[#8B0000] hover:bg-[#8B0000]/5"
      >
        &minus;
      </button>
      <span className="font-bold text-[#2C2C2C]" aria-live="polite">
        {inCart.qty} in cart
      </span>
      <button
        type="button"
        aria-label={`Add one more ${item.name}`}
        onClick={() => setQty(item.id, inCart.qty + 1)}
        className="w-11 h-11 rounded-full text-xl text-[#8B0000] hover:bg-[#8B0000]/5"
      >
        +
      </button>
    </div>
  );
}