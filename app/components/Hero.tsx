"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

function isOpenInLagos(): boolean {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date())
  );
  return hour >= 6 && hour < 22;
}

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#F4D03F" />
      <path d="M7 12.5l3.2 3.2L17 9" stroke="#2C2C2C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Hero() {
  const [mode, setMode] = useState<"pickup" | "delivery">("pickup");
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    setOpen(isOpenInLagos());
    const timer = setInterval(() => setOpen(isOpenInLagos()), 60000);
    return () => clearInterval(timer);
  }, []);

  const statusText =
    open === null
      ? "Open every day, 6am to 10pm"
      : open
      ? "Open now, closes 10pm"
      : "Closed now, opens 6am";

  const dotColor = open === false ? "bg-gray-400" : "bg-[#27AE60]";

  return (
    <>
      <section className="relative bg-white overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-10 pb-20 lg:pt-16 lg:pb-28 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: words and buttons */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm text-[#2C2C2C] shadow-sm">
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${dotColor}`} aria-hidden="true" />
              {statusText}
            </div>

            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-7xl font-bold leading-[1.05] tracking-tight text-[#2C2C2C]">
              Hot Nigerian food,{" "}
              <span className="text-[#8B0000]">ordered in a minute.</span>
            </h1>

            <p className="mt-5 text-base md:text-lg text-[#666666] max-w-xl">
              Pick your meal, pay online and watch it come together. Pickup or
              delivery near AFUED, 6am to 10pm, even on Sundays.
            </p>

            {/* Pickup / Delivery */}
            <div className="mt-7">
              <div
                role="group"
                aria-label="How do you want your food?"
                className="inline-flex rounded-full bg-[#F3F3F3] p-1"
              >
                {(["pickup", "delivery"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`min-h-[44px] px-6 rounded-full text-sm font-medium capitalize transition-colors ${
                      mode === m
                        ? "bg-[#8B0000] text-white"
                        : "text-[#2C2C2C] hover:bg-white"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {mode === "delivery" && (
                <p className="mt-2 text-sm text-[#666666]">
                  Delivery areas and fees will be added soon.
                </p>
              )}
            </div>

            {/* Buttons */}
            <div className="mt-7 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <a
                href="/menu"
                className="w-full sm:w-auto bg-[#8B0000] text-white font-medium px-8 py-3.5 rounded-full text-base hover:bg-[#6B0000] transition-colors text-center"
              >
                Order now
              </a>
              <a
                href="/contact"
                className="w-full sm:w-auto bg-white text-[#2C2C2C] font-medium px-8 py-3.5 rounded-full text-base border border-gray-300 hover:bg-gray-50 transition-colors text-center"
              >
                Find us
              </a>
            </div>

            {/* Small facts */}
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#2C2C2C]">
              <li className="flex items-center gap-2"><Check />Pay securely online</li>
              <li className="flex items-center gap-2"><Check />Live order tracking</li>
              <li className="flex items-center gap-2"><Check />Open every day</li>
            </ul>
          </div>

          {/* Right: photo panel with sample cards */}
          <div className="relative pb-8 lg:pb-0">
            <div className="relative aspect-[4/5] sm:aspect-[5/4] rounded-3xl bg-[#8B0000] overflow-hidden flex flex-col items-center justify-center text-center text-white p-6">
              <Image
                src="/logo-square.png"
                alt="Uptimyzas Kitchen"
                width={96}
                height={96}
                className="h-24 w-24 rounded-2xl"
              />
              <p className="mt-4 text-sm text-white/80 max-w-[14rem]">
                Photo placeholder. A real overhead photo of your jollof goes here.
              </p>
              <span className="absolute bottom-4 right-4 rounded-full bg-[#F4D03F] px-3 py-1 text-xs font-medium text-[#2C2C2C]">
                Sample preview
              </span>
            </div>

            {/* Order tracking card (sample) */}
            <div className="absolute top-4 right-3 sm:-top-4 sm:-right-4 w-60 sm:w-64 rounded-2xl bg-white p-4 shadow-xl">
              <div className="flex items-center justify-between text-xs text-[#666666]">
                <span>Order #2041</span>
                <span className="flex items-center gap-1.5 font-medium text-[#2C2C2C]">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#F4D03F]" aria-hidden="true" />
                  Cooking now
                </span>
              </div>
              <div className="mt-3 flex gap-1.5" aria-hidden="true">
                <span className="h-1.5 flex-1 rounded-full bg-[#8B0000]" />
                <span className="h-1.5 flex-1 rounded-full bg-[#8B0000]" />
                <span className="h-1.5 flex-1 rounded-full bg-gray-200" />
                <span className="h-1.5 flex-1 rounded-full bg-gray-200" />
              </div>
              <p className="mt-3 text-sm font-medium text-[#2C2C2C]">Your food is on the stove.</p>
              <p className="text-xs text-[#666666]">We&apos;ll tell you the moment it&apos;s ready.</p>
            </div>

            {/* Quick add card (sample) */}
            <div className="absolute bottom-0 left-3 sm:-left-6 sm:bottom-6 flex items-center gap-3 rounded-2xl bg-white p-3 pr-4 shadow-xl">
              <div>
                <p className="text-sm font-medium text-[#2C2C2C]">Jollof Rice</p>
                <p className="text-sm text-[#666666]">&#8358;800</p>
              </div>
              <button
                type="button"
                aria-label="Add Jollof Rice (sample)"
                className="w-11 h-11 rounded-full bg-[#F4D03F] text-[#2C2C2C] text-2xl leading-none font-medium hover:bg-[#d4a500] transition-colors"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Bottom fade into the next section */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none">
          <div className="h-6 bg-gradient-to-t from-[#FDF6F0] to-transparent" />
          <div className="h-4 bg-[#FDF6F0]" />
        </div>
      </section>

      {/* Peek-through: beginning of Pillars section (kept as it was) */}
      <div className="bg-[#FDF6F0] -mt-2 relative z-10">
        <div className="max-w-5xl mx-auto px-4 pt-10 pb-6">
          <p className="text-[#666666] text-sm uppercase tracking-widest mb-3 text-center reveal-on-scroll">Why us</p>
          <h2 className="text-3xl md:text-4xl font-bold text-[#2C2C2C] text-center reveal-on-scroll">
            Three things that matter
          </h2>
        </div>
      </div>
    </>
  );
}