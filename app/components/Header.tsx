"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import CartButton from "./CartButton";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

const links = [
  { href: "/menu", label: "Menu" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  // See-through only on top of the home page picture
  const clear = pathname === "/" && !scrolled && !menuOpen;
  const close = () => setMenuOpen(false);

  const account = [
    ...(user?.email === "uptimyzask@gmail.com" ? [{ href: "/admin/orders", label: "Admin" }] : []),
    user ? { href: "/account", label: "Account" } : { href: "/auth/login", label: "Sign in" },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors ${
        clear ? "bg-gradient-to-b from-black/75 to-transparent text-white" : "border-b border-gray-200 bg-white text-[#2C2C2C]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-6">
        <Link href="/" onClick={close} className="flex min-w-0 items-center gap-3">
          <Image src="/logo.png" alt="" width={44} height={44} className="h-11 w-11 flex-shrink-0" />
          <span className="truncate text-lg font-bold">Uptimyzas Kitchen</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
          {[...links, ...account].map((l) => (
            <Link key={l.href} href={l.href} className="py-2 underline-offset-8 hover:underline">
              {l.label}
            </Link>
          ))}
          {user && (
            <button type="button" onClick={handleSignOut} className="py-2 underline-offset-8 hover:underline">
              Sign out
            </button>
          )}
          <a href="https://wa.me/2348155423980" target="_blank" rel="noopener noreferrer" className="py-2 underline-offset-8 hover:underline">
            WhatsApp
          </a>
          <CartButton />
        </nav>

        <div className="flex flex-shrink-0 items-center gap-2 md:hidden">
          <CartButton />
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-md border border-current"
          >
            <span className={`block h-0.5 w-5 bg-current transition-transform ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`block h-0.5 w-5 bg-current ${menuOpen ? "opacity-0" : ""}`} />
            <span className={`block h-0.5 w-5 bg-current transition-transform ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-gray-200 px-5 py-2 md:hidden">
          {[...links, ...account].map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className="block border-b border-gray-100 py-4 text-lg font-medium">
              {l.label}
            </Link>
          ))}
          <a href="https://wa.me/2348155423980" target="_blank" rel="noopener noreferrer" onClick={close} className="block py-4 text-lg font-medium">
            Chat on WhatsApp
          </a>
          {user && (
            <button type="button" onClick={handleSignOut} className="block w-full border-t border-gray-100 py-4 text-left text-lg font-medium">
              Sign out
            </button>
          )}
        </nav>
      )}
    </header>
  );
}