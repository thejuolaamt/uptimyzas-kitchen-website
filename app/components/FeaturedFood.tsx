"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCart, formatNaira } from "@/lib/cart";

type Food = { id: string; name: string; description: string | null; price: number; image_url: string | null };

export default function FeaturedFood() {
  const [foods, setFoods] = useState<Food[] | null>(null);
  const { items, add } = useCart();

  useEffect(() => {
    supabase
      .from("menu_items")
      .select("id, name, description, price, image_url")
      .eq("available", true)
      .eq("popular", true)
      .order("created_at", { ascending: false })
      .limit(4)
      .then(({ data }) => setFoods(data ?? []));
  }, []);

  // Hide the whole section if there is nothing to show
  if (foods?.length === 0) return null;

  return (
    <section className="bg-white py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight text-[#2C2C2C] md:text-4xl">Popular food</h2>
          <Link href="/menu" className="py-2 font-medium text-[#8B0000] hover:underline">
            See full menu
          </Link>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {foods === null &&
            [1, 2, 3, 4].map((n) => (
              <li key={n} className="h-32 animate-pulse rounded-md bg-gray-100 sm:h-80" />
            ))}

          {foods?.map((f) => {
            const qty = items.find((i) => i.id === f.id)?.qty ?? 0;
            return (
              <li key={f.id} className="flex overflow-hidden rounded-md border border-gray-200 sm:flex-col">
                <div className="relative w-32 flex-shrink-0 bg-gray-100 sm:aspect-square sm:w-full">
                  {f.image_url && (
                    <Image
                      src={f.image_url}
                      alt={f.name}
                      fill
                      sizes="(max-width: 640px) 128px, (max-width: 1024px) 50vw, 280px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-4">
                  <h3 className="text-lg font-bold text-[#2C2C2C]">{f.name}</h3>
                  {f.description && <p className="mt-1 line-clamp-2 text-sm text-[#666666]">{f.description}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <span className="text-lg font-bold text-[#2C2C2C]">{formatNaira(Number(f.price))}</span>
                    <button
                      type="button"
                      onClick={() => add({ id: f.id, name: f.name, price: Number(f.price), image_url: f.image_url ?? undefined })}
                      className="min-h-11 rounded-md border border-[#8B0000] px-4 text-sm font-medium text-[#8B0000] hover:bg-[#8B0000] hover:text-white"
                    >
                      {qty > 0 ? `Add more (${qty})` : "Add to cart"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}