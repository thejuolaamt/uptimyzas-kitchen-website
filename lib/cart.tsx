"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  image_url?: string;
  qty: number;
};
export type CartInput = Omit<CartItem, "qty">;

const KEY = "uk-cart-v1";
const MAX_QTY = 20;

export function formatNaira(n: number) {
  return "\u20A6" + n.toLocaleString("en-NG");
}

function isValid(x: unknown): x is CartItem {
  const i = x as CartItem;
  return (
    !!i &&
    typeof i.id === "string" &&
    typeof i.name === "string" &&
    typeof i.price === "number" &&
    Number.isFinite(i.price) &&
    typeof i.qty === "number" &&
    i.qty > 0
  );
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (item: CartInput) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  // Load the saved cart once, after the page loads in the browser
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.filter(isValid));
      }
    } catch {}
    setReady(true);
  }, []);

  // Save on every change (but only after the first load, so we never wipe it)
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const add = useCallback((input: CartInput) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === input.id);
      if (found) {
        return prev.map((i) =>
          i.id === input.id ? { ...i, qty: Math.min(i.qty + 1, MAX_QTY) } : i
        );
      }
      return [...prev, { ...input, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.id !== id)
        : prev.map((i) =>
            i.id === id ? { ...i, qty: Math.min(qty, MAX_QTY) } : i
          )
    );
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.qty, 0),
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
    }),
    [items, open, add, setQty, remove, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}