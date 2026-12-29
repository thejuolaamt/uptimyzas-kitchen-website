"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCart, formatNaira } from "@/lib/cart";

type Food = { id: string; name: string; price: number; image_url: string | null };

function isOpenInLagos() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date())
  );
  return hour >= 6 && hour < 22;
}

export default function Hero() {
  const [open, setOpen] = useState<boolean | null>(null);
  const [foods, setFoods] = useState<Food[] | null>(null);
  const { items, add, setOpen: openCart } = useCart();

  useEffect(() => {
    setOpen(isOpenInLagos());
    const timer = setInterval(() => setOpen(isOpenInLagos()), 60000);
    supabase
      .from("menu_items")
      .select("id, name, price, image_url")
      .eq("available", true)
      .order("popular", { ascending: false })
      .limit(4)
      .then(({ data }) => setFoods(data ?? []));
    return () => clearInterval(timer);
  }, []);

  const status =
    open === null ? "Open daily, 6am to 10pm" : open ? "Open now until 10pm" : "Closed now. Opens 6am";

  return (
    <>
      <section className="bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16 lg:py-24 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm text-[#666666]">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${open === false ? "bg-gray-400" : "bg-[#27AE60]"}`}
              />
              {status}
            </p>
            <h1 className="mt-4 text-[2.5rem] sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-[#2C2C2C]">
              Hot food, ready when you are.
            </h1>
            <p className="mt-4 max-w-md text-base lg:text-lg text-[#666666]">
              Order and pay online, then pick it up opposite Adeyemi Federal University, Ondo.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link
                href="/menu"
                className="rounded-sm bg-[#8B0000] px-8 py-3.5 text-center font-medium text-white hover:bg-[#6B0000] transition-colors"
              >
                Order now
              </Link>
              <Link
                href="/contact"
                className="rounded-sm border border-gray-300 px-8 py-3.5 text-center font-medium text-[#2C2C2C] hover:bg-gray-50 transition-colors"
              >
                Find us
              </Link>
            </div>
          </div>

          <div className="rounded-sm border border-gray-200">
            <div className="flex items-baseline justify-between border-b border-gray-200 px-4 py-3">
              <h2 className="font-bold text-[#2C2C2C]">On the menu</h2>
              <Link href="/menu" className="text-sm text-[#8B0000] hover:underline">
                See all
              </Link>
            </div>

            <ul className="grid md:grid-cols-2 lg:grid-cols-1 md:gap-x-4">
              {foods === null &&
                [1, 2, 3, 4].map((n) => (
                  <li key={n} className="p-4">
                    <div className="h-14 rounded-sm bg-gray-100 animate-pulse" />
                  </li>
                ))}
              {foods?.map((f) => {
                const qty = items.find((i) => i.id === f.id)?.qty ?? 0;
                return (
                  <li key={f.id} className="flex items-center gap-3 border-b border-gray-100 p-4">
                    <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-sm bg-gray-100">
                      {f.image_url && (
                        <Image src={f.image_url} alt="" fill sizes="56px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[#2C2C2C]">{f.name}</p>
                      <p className="text-sm text-[#666666]">{formatNaira(Number(f.price))}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Add ${f.name} to cart`}
                      onClick={() =>
                        add({ id: f.id, name: f.name, price: Number(f.price), image_url: f.image_url ?? undefined })
                      }
                      className="min-h-11 min-w-16 rounded-sm border border-gray-300 px-3 text-sm font-medium text-[#2C2C2C] hover:border-[#8B0000] hover:text-[#8B0000] transition-colors"
                    >
                      {qty > 0 ? `Add (${qty})` : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>

            {foods?.length === 0 && (
              <p className="p-4 text-sm text-[#666666]">The menu could not load. Please open the full menu.</p>
            )}

            {items.length > 0 && (
              <button
                type="button"
                onClick={() => openCart(true)}
                className="w-full bg-[#2C2C2C] py-3.5 font-medium text-white hover:bg-black transition-colors"
              >
                View cart
              </button>
            )}
          </div>
        </div>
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