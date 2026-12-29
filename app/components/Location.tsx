"use client";

import { useState, useEffect } from "react";

// Uptimyzas Kitchen position on the map
const SPOT = "7.075771,4.827412";

export default function Location() {
  const [isOpen, setIsOpen] = useState<boolean | null>(null);

  useEffect(() => {
    function check() {
      // Always use Nigerian time
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Lagos" }).format(new Date())
      );
      setIsOpen(hour >= 6 && hour < 22);
    }
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="bg-white py-14 md:py-20">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-6 lg:grid-cols-[2fr_3fr] lg:items-stretch">
        <div className="flex flex-col justify-center">
          <h2 className="text-3xl font-bold tracking-tight text-[#2C2C2C] md:text-4xl">Walk in and eat</h2>
          <p className="mt-4 text-lg text-[#666666]">
            Beside Eric photoshop, opposite Adeyemi Federal University of Education, Ondo.
          </p>

          <p className="mt-4 flex items-center gap-2 font-medium text-[#2C2C2C]">
            {isOpen !== null && (
              <span className={`h-3 w-3 rounded-full ${isOpen ? "bg-[#27AE60]" : "bg-red-600"}`} />
            )}
            {isOpen === null ? "" : isOpen ? "Open now." : "Closed now."} 6am to 10pm, every day.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${SPOT}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-[#8B0000] px-8 py-4 text-center font-medium text-white hover:bg-[#6B0000]"
            >
              Get directions
            </a>
            <a
              href="tel:+2348155423980"
              className="rounded-md border border-gray-300 px-8 py-4 text-center font-medium text-[#2C2C2C] hover:border-[#8B0000]"
            >
              Call 0815 542 3980
            </a>
          </div>
        </div>

        <iframe
          title="Map showing Uptimyzas Kitchen"
          src={`https://maps.google.com/maps?q=${SPOT}&z=17&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-80 w-full rounded-md border border-gray-200 lg:h-full lg:min-h-[420px]"
        />
      </div>
    </section>
  );
}