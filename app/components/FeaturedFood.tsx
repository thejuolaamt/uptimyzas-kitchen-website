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
    <section className="bg-white pt-12 md:pt-16">
      <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-5 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight text-[#2C2C2C] md:text-5xl">Popular food</h2>
        <Link href="/menu" className="py-2 font-medium text-[#8B0000] hover:underline">
          See full menu
        </Link>
      </div>

      <ul className="mt-6 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
        {foods === null &&
          [1, 2, 3, 4].map((n) => <li key={n} className="aspect-[4/5] animate-pulse bg-gray-200" />)}

        {foods?.map((f) => {
          const qty = items.find((i) => i.id === f.id)?.qty ?? 0;
          return (
            <li key={f.id} className="relative aspect-[4/5] overflow-hidden bg-[#2C2C2C]">
              {f.image_url && (
                <Image
                  src={f.image_url}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h3 className="text-3xl font-bold leading-tight tracking-tight">{f.name}</h3>
                <p className="mt-1 text-xl font-bold">{formatNaira(Number(f.price))}</p>
                <button
                  type="button"
                  aria-label={`Add ${f.name} to cart`}
                  onClick={() => add({ id: f.id, name: f.name, price: Number(f.price), image_url: f.image_url ?? undefined })}
                  className="mt-4 w-full rounded-md bg-[#8B0000] py-3.5 font-medium text-white hover:bg-[#6B0000]"
                >
                  {qty > 0 ? `Add one more (${qty} in cart)` : "Add to cart"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}