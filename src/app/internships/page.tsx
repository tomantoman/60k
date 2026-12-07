"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { InternshipListing, SessionUser } from "@/lib/db";

export default function InternshipsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [internships, setInternships] = useState<InternshipListing[]>([]);
  const [ratings, setRatings] = useState<Record<string, { avg: number; count: number }>>({});
  const [msg, setMsg] = useState("");

  async function load() {
    const [authRes, intRes] = await Promise.all([fetch("/api/auth"), fetch("/api/internships")]);
    const authData = (await authRes.json()) as { user: SessionUser | null };
    const intData = (await intRes.json()) as {
      internships: InternshipListing[];
      ratings: Record<string, { avg: number; count: number }>;
    };
    setUser(authData.user);
    setInternships(intData.internships);
    setRatings(intData.ratings);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/auth"), fetch("/api/internships")])
      .then(([a, i]) => Promise.all([a.json(), i.json()]))
      .then(([authData, intData]: [{ user: SessionUser | null }, { internships: InternshipListing[]; ratings: Record<string, { avg: number; count: number }> }]) => {
        if (!active) return;
        setUser(authData.user);
        setInternships(intData.internships);
        setRatings(intData.ratings);
      });
    return () => {
      active = false;
    };
  }, []);

  const myRating = user?.mentorId && ratings[user.mentorId] ? ratings[user.mentorId].avg : user?.role === "buddy" ? 4.5 : 0;

  async function apply(internshipId: string) {
    if (!user) return;
    setMsg("");
    const res = await fetch("/api/internships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        internshipId,
        userEmail: user.email,
        userRole: user.role,
        mentorId: user.mentorId,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMsg(data.error ?? "Хүсэлт илгээхэд алдаа гарлаа.");
    } else {
      setMsg("Дадлагын хүсэлт амжилттай бүртгэгдлээ!");
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Дадлага</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Buddy оюутнууд бусдад тусалж цуглуулсан үнэлгээн дээрээ тулгуурлан дадлагад хамрагдах боломжтой.
        </p>
      </div>

      {user?.role === "buddy" ? (
        <div className="rounded-lg border border-ufe-blue/25 bg-ufe-blue/5 p-4 text-sm dark:border-white/15 dark:bg-white/5">
          Таны одоогийн Buddy үнэлгээ: <strong className="text-ufe-blue dark:text-ufe-yellow">★ {myRating}/5</strong>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-black/20 p-4 text-xs text-zinc-600 dark:border-white/20 dark:text-zinc-400">
          Дадлагад хүсэлт илгээхийн тулд баталгаажсан <strong>Buddy</strong> эрхтэй байх шаардлагатай.{" "}
          <Link href="/mentors" className="text-ufe-blue underline dark:text-blue-300">
            Buddy болох хүсэлт илгээх →
          </Link>
        </div>
      )}

      {msg && <p className="text-xs font-medium text-ufe-blue dark:text-ufe-yellow">{msg}</p>}

      <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
        {internships.map((item) => {
          const applied = user ? item.applicants.includes(user.email.toLowerCase()) : false;
          const eligible = user?.role === "buddy" && myRating >= item.minRating;

          return (
            <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-ufe-blue dark:text-white">{item.role}</h2>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    Шаардлага: ★ {item.minRating}+
                  </span>
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {item.company} · {item.location} · {item.paid ? "Цалинтай" : "Цалингүй"}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.skills.map((s) => (
                    <span key={s} className="rounded bg-ufe-blue/10 px-2 py-0.5 text-xs text-ufe-blue dark:bg-white/10 dark:text-blue-200">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="shrink-0">
                {applied ? (
                  <span className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-semibold text-white">
                    ✓ Хүсэлт илгээсэн
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!eligible}
                    onClick={() => apply(item.id)}
                    className="rounded-md bg-ufe-blue px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Хүсэлт илгээх
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
