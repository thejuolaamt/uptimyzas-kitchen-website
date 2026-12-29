"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart, formatNaira } from "@/lib/cart";

type Food = { id: string; name: string; description: string | null; price: number; image_url: string | null };

// Full screen, minus the 4rem header
const screen = "h-[calc(100svh-4rem)] min-h-[480px]";

export default function Hero() {
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const list = useRef<HTMLUListElement>(null);
  const touched = useRef(0);
  const { items, add } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    supabase
      .from("menu_items")
      .select("id, name, description, price, image_url")
      .eq("available", true)
      .not("image_url", "is", null)
      .neq("image_url", "")
      .order("popular", { ascending: false })
      .limit(8)
      .then(({ data }) => setFoods(data ?? []));
  }, []);

  const count = foods?.length ?? 0;

  function goTo(n: number) {
    const el = list.current;
    if (!el || count === 0) return;
    el.scrollTo({ left: ((n + count) % count) * el.clientWidth, behavior: "smooth" });
  }

  // Change picture every 5 seconds, but wait if the customer is using it
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setInterval(() => {
      const busy =
        document.hidden ||
        Date.now() - touched.current < 8000 ||
        list.current?.querySelector(":focus-visible");
      if (!busy) goTo(current + 1);
    }, 5000);
    return () => clearInterval(timer);
  }, [playing, count, current]);

  function orderNow(f: Food) {
    if (!items.some((i) => i.id === f.id)) {
      add({ id: f.id, name: f.name, price: Number(f.price), image_url: f.image_url ?? undefined });
    }
    router.push("/checkout");
  }

  const touch = () => {
    touched.current = Date.now();
  };

  const control =
    "h-11 rounded-md border border-white/50 bg-black/40 text-white hover:bg-black/70";

  return (
    <>
      <section className={`relative bg-[#2C2C2C] ${screen}`}>
        <h1 className="sr-only">Order food from Uptimyzas Kitchen, Ondo</h1>

        {foods === null && <div className="h-full animate-pulse bg-[#3a3a3a]" />}

        {foods?.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center text-white">
            <p className="text-3xl font-bold">Hot food in Ondo</p>
            <Link href="/menu" className="rounded-md bg-[#8B0000] px-8 py-4 font-medium hover:bg-[#6B0000]">
              Order from the menu
            </Link>
          </div>
        )}

        {count > 0 && (
          <>
            <ul
              ref={list}
              aria-label="Food you can order"
              onPointerDown={touch}
              onTouchMove={touch}
              onWheel={touch}
              onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              className="flex h-full overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {foods!.map((f, n) => (
                <li key={f.id} inert={n !== current} className="relative h-full w-full flex-shrink-0 snap-start">
                  <Image
                    src={f.image_url!}
                    alt=""
                    fill
                    sizes="100vw"
                    loading={n === 0 ? "eager" : "lazy"}
                    fetchPriority={n === 0 ? "high" : "auto"}
                    className="object-cover"
                  />
                  {/* Dark shade so the words are easy to read */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0">
                    <div className="mx-auto max-w-6xl px-5 pb-24 text-white sm:px-6 md:pb-28">
                      <h2 className="text-5xl font-bold leading-none tracking-tight md:text-7xl">{f.name}</h2>
                      <p className="mt-3 text-2xl font-bold md:text-3xl">{formatNaira(Number(f.price))}</p>
                      {f.description && (
                        <p className="mt-2 line-clamp-2 max-w-xl text-white/90 md:text-lg">{f.description}</p>
                      )}
                      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => orderNow(f)}
                          className="rounded-md bg-[#8B0000] px-12 py-4 text-lg font-medium text-white hover:bg-[#6B0000]"
                        >
                          Order now
                        </button>
                        <Link
                          href="/menu"
                          className="rounded-md border border-white/70 px-8 py-4 text-center text-lg font-medium text-white hover:bg-white hover:text-[#2C2C2C]"
                        >
                          See full menu
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {count > 1 && (
              <div className="absolute inset-x-0 bottom-6">
                <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 px-5 sm:px-6">
                  <button type="button" onClick={() => setPlaying(!playing)} className={`${control} px-4 text-sm`}>
                    {playing ? "Pause" : "Play"}
                  </button>
                  <button type="button" aria-label="Previous food" onClick={() => { touch(); goTo(current - 1); }} className={`${control} w-11 text-2xl`}>
                    &#8249;
                  </button>
                  <button type="button" aria-label="Next food" onClick={() => { touch(); goTo(current + 1); }} className={`${control} w-11 text-2xl`}>
                    &#8250;
                  </button>
                </div>
              </div>
            )}
          </>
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