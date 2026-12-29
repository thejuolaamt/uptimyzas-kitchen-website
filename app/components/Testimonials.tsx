"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Review = { id: string; name: string; comment: string; rating: number };

const button = "rounded-md bg-[#8B0000] px-8 py-4 font-medium text-white hover:bg-[#6B0000] disabled:opacity-50";

function Stars({ value }: { value: number }) {
  return (
    <p aria-label={`${value} out of 5 stars`} className="text-xl tracking-wide">
      <span className="text-[#d4a500]">{"\u2605".repeat(value)}</span>
      <span className="text-gray-300">{"\u2605".repeat(5 - value)}</span>
    </p>
  );
}

export default function Testimonials() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("testimonials")
      .select("id, name, comment, rating")
      .order("created_at", { ascending: false })
      .limit(3);
    setReviews(data ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || rating === 0 || !comment.trim()) return;
    setSending(true);
    setMessage("");

    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    const name = profile?.full_name || user.email?.split("@")[0] || "Customer";

    const { error } = await supabase
      .from("testimonials")
      .insert({ user_id: user.id, name, comment: comment.trim(), rating });

    setSending(false);
    if (error) {
      setMessage("Your review was not saved. Please try again.");
      return;
    }
    setRating(0);
    setComment("");
    setShowForm(false);
    setMessage("Thank you. Your review is saved.");
    load();
  }

  return (
    <section className="bg-[#F9F9F9] py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight text-[#2C2C2C] md:text-5xl">What people are saying</h2>

        {reviews === null && <div className="mt-8 h-40 animate-pulse rounded-md bg-gray-200" />}

        {reviews?.length === 0 && <p className="mt-4 text-lg text-[#666666]">No reviews yet. Be the first.</p>}

        {reviews && reviews.length > 0 && (
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col rounded-md border border-gray-200 bg-white p-6">
                <Stars value={Math.max(0, Math.min(5, Math.round(r.rating)))} />
                <p className="mt-3 break-words text-lg text-[#2C2C2C]">{r.comment}</p>
                <p className="mt-auto pt-4 font-bold text-[#2C2C2C]">{r.name}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          {!user && (
            <Link href="/auth/login" className={`inline-block ${button}`}>
              Sign in to leave a review
            </Link>
          )}
          {user && !showForm && (
            <button type="button" onClick={() => { setShowForm(true); setMessage(""); }} className={button}>
              Leave a review
            </button>
          )}

          {user && showForm && (
            <form onSubmit={submit} className="max-w-lg">
              <div role="group" aria-label="Your rating" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    aria-pressed={rating === n}
                    onClick={() => setRating(n)}
                    className={`h-11 w-11 text-3xl ${n <= rating ? "text-[#d4a500]" : "text-gray-300"}`}
                  >
                    {"\u2605"}
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                aria-label="Your review"
                placeholder="How was your food?"
                rows={3}
                maxLength={300}
                required
                className="mt-3 w-full rounded-md border border-gray-300 bg-white p-4 outline-none focus:border-[#8B0000]"
              />
              <div className="mt-3 flex items-center gap-4">
                <button type="submit" disabled={sending || rating === 0 || !comment.trim()} className={button}>
                  {sending ? "Saving..." : "Post review"}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="py-3 text-[#666666] hover:underline">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {message && <p role="status" className="mt-3 font-medium text-[#2C2C2C]">{message}</p>}
        </div>
      </div>
    </section>
  );
}