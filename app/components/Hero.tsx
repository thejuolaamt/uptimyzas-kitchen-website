"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart, formatNaira } from "@/lib/cart";

type Food = { id: string; name: string; description: string | null; price: number; image_url: string | null };

export default function Hero() {
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [picked, setPicked] = useState<Food | null>(null);
  const [playing, setPlaying] = useState(true);
  const list = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const hovering = useRef(false);
  const touched = useRef(0);
  const { items, add } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    supabase
      .from("menu_items")
      .select("id, name, description, price, image_url")
      .eq("available", true)
      .order("popular", { ascending: false })
      .limit(12)
      .then(({ data }) => setFoods(data ?? []));
  }, []);

  function slide(direction: 1 | -1) {
    const el = list.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    const atStart = el.scrollLeft <= 8;
    if (direction === 1 && atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (direction === -1 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    else el.scrollBy({ left: direction * (card.offsetWidth + 16), behavior: "smooth" });
  }

  // Auto move, but wait while the customer is looking or touching
  useEffect(() => {
    if (!playing || picked) return;
    const timer = setInterval(() => {
      const busy =
        document.hidden ||
        hovering.current ||
        Date.now() - touched.current < 6000 ||
        list.current?.querySelector(":focus-visible");
      if (!busy) slide(1);
    }, 3500);
    return () => clearInterval(timer);
  }, [playing, picked]);

  useEffect(() => {
    if (picked) dialog.current?.showModal();
  }, [picked]);

  function addToCart(f: Food) {
    add({ id: f.id, name: f.name, price: Number(f.price), image_url: f.image_url ?? undefined });
  }

  function orderNow(f: Food) {
    if (!items.some((i) => i.id === f.id)) addToCart(f);
    router.push("/checkout");
  }

  const touch = () => {
    touched.current = Date.now();
  };
  const arrow = "h-11 w-11 rounded-full bg-white border border-gray-200 text-xl text-[#2C2C2C] hover:border-[#8B0000]";
  const inCart = picked ? items.find((i) => i.id === picked.id)?.qty ?? 0 : 0;

  return (
    <>
      <section className="bg-[#FDF6F0] pt-6 pb-8 md:pt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#2C2C2C]">
            What are you eating today?
          </h1>
          <p className="mt-2 text-[#666666] md:text-lg">
            Hot food in Ondo, 6am to 10pm. Order here and pick it up.
          </p>

          <ul
            ref={list}
            aria-label="Food you can order"
            onPointerDown={touch}
            onTouchMove={touch}
            onWheel={touch}
            onMouseEnter={() => (hovering.current = true)}
            onMouseLeave={() => (hovering.current = false)}
            className="mt-6 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {foods === null &&
              [1, 2, 3].map((n) => (
                <li key={n} className="h-96 w-[82%] sm:w-[46%] lg:w-[32%] flex-shrink-0 rounded-lg bg-white animate-pulse" />
              ))}
            {foods?.map((f) => (
              <li key={f.id} className="w-[82%] sm:w-[46%] lg:w-[32%] flex-shrink-0 snap-start overflow-hidden rounded-lg bg-white">
                <button type="button" onClick={() => setPicked(f)} className="block w-full text-left">
                  <span className="relative block aspect-square lg:aspect-[4/3] bg-gray-100">
                    {f.image_url && (
                      <Image src={f.image_url} alt="" fill sizes="(max-width: 640px) 82vw, (max-width: 1024px) 46vw, 370px" className="object-cover" />
                    )}
                  </span>
                  <span className="flex items-baseline justify-between gap-3 px-4 pt-3">
                    <span className="truncate text-xl font-bold text-[#2C2C2C]">{f.name}</span>
                    <span className="text-lg font-bold text-[#8B0000]">{formatNaira(Number(f.price))}</span>
                  </span>
                </button>
                <div className="p-4 pt-3">
                  <button
                    type="button"
                    onClick={() => orderNow(f)}
                    className="w-full rounded-full bg-[#8B0000] py-3.5 font-medium text-white hover:bg-[#6B0000] active:scale-[0.98] transition"
                  >
                    Order now
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {foods?.length === 0 && <p className="text-[#666666]">The menu could not load. Please open the full menu.</p>}

          <div className="mt-4 flex items-center justify-between gap-3">
            <Link href="/menu" className="font-medium text-[#8B0000] hover:underline">
              See the full menu
            </Link>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPlaying(!playing)} className="px-2 py-3 text-sm text-[#666666] hover:underline">
                {playing ? "Pause" : "Play"}
              </button>
              <button type="button" aria-label="Previous food" onClick={() => { touch(); slide(-1); }} className={arrow}>&#8249;</button>
              <button type="button" aria-label="Next food" onClick={() => { touch(); slide(1); }} className={arrow}>&#8250;</button>
            </div>
          </div>
        </div>

        {picked && (
          <dialog
            ref={dialog}
            aria-label={picked.name}
            onClose={() => setPicked(null)}
            onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
            className="m-auto mb-0 sm:mb-auto w-full max-w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-lg sm:rounded-lg bg-white p-0 backdrop:bg-black/60"
          >
            <div className="relative aspect-[4/3] bg-gray-100">
              {picked.image_url && <Image src={picked.image_url} alt={picked.name} fill sizes="450px" className="object-cover" />}
              <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="absolute right-3 top-3 h-11 w-11 rounded-full bg-white text-2xl text-[#2C2C2C]">
                &times;
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-2xl font-bold text-[#2C2C2C]">{picked.name}</h2>
                <span className="text-xl font-bold text-[#8B0000]">{formatNaira(Number(picked.price))}</span>
              </div>
              {picked.description && <p className="mt-2 text-[#666666]">{picked.description}</p>}
              <button type="button" onClick={() => orderNow(picked)} className="mt-5 w-full rounded-full bg-[#8B0000] py-4 font-medium text-white hover:bg-[#6B0000]">
                Order now
              </button>
              <button type="button" onClick={() => addToCart(picked)} className="mt-2 w-full rounded-full border border-gray-300 py-3.5 font-medium text-[#2C2C2C] hover:bg-gray-50">
                {inCart > 0 ? `Add one more (${inCart} in cart)` : "Add to cart"}
              </button>
            </div>
          </dialog>
        )}
      </section>

      {/* Heading for the section below */}
      <div className="bg-[#FDF6F0]">
        <div className="max-w-5xl mx-auto px-4 pt-12 pb-6">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-[#2C2C2C]">Three things that matter</h2>
        </div>
      </div>
    </>
  );
}