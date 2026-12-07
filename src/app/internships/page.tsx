"use client";

import Link from "next/link";
import { Icon } from "@/components/icon";
import { PortalHero } from "@/components/portal-hero";
import { Tag } from "@/components/ui";
import { StarBadge, Stars } from "@/components/stars";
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

  const myRating = user?.role === "buddy" ? ratings[user.mentorId ?? user.id]?.avg ?? 4.5 : 0;

  async function apply(internshipId: string) {
    if (!user) return;
    setMsg("");
    const res = await fetch("/api/internships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ internshipId }),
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
    <div className="portal-enter space-y-5">
      <PortalHero title="Дадлага" photo="/internship-team.jpg" summary="Buddy оюутнуудад нээлттэй ажлын туршлага." />

      {user?.role === "buddy" ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-ufe-blue/25 bg-ufe-blue/5 p-4 text-sm dark:border-white/15 dark:bg-white/5">
          Таны одоогийн Buddy үнэлгээ: <Stars value={myRating} size="lg" />
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-black/20 p-4 text-xs text-zinc-600 dark:border-white/20 dark:text-zinc-400">
          Зөвхөн баталгаажсан Buddy хүсэлт илгээнэ.{" "}
          <Link href="/mentors" className="text-ufe-blue underline dark:text-blue-300">
            Buddy болох хүсэлт илгээх →
          </Link>
        </div>
      )}

      {msg && <p role="status" className="text-xs font-medium text-ufe-blue dark:text-ufe-yellow">{msg}</p>}

      <div className="portal-card-grid">
        {internships.map((item) => {
          const applied = user ? item.applicants.includes(user.email.toLowerCase()) : false;
          const eligible = user?.role === "buddy" && myRating >= item.minRating;

          return (
            <article key={item.id} className="portal-panel portal-tile flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="portal-glyph"><Icon name="briefcase" /></span>
                <span className="flex flex-col items-end gap-1 text-[11px] text-(--muted)">
                  <StarBadge value={item.minRating} suffix="+" />
                  {user?.role === "buddy" && (eligible ? <span className="font-semibold text-green-700 dark:text-green-400">✓ Шаардлага хангасан</span>
                    : <span>{(item.minRating - myRating).toFixed(1)} оноо дутуу</span>)}
                </span>
              </div>
              <div>
                <h2 className="font-bold">{item.role}</h2>
                <p className="mt-0.5 text-sm text-(--muted)">{item.company}</p>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-(--muted)"><Icon name="pin" className="size-4 shrink-0" />{item.location} · {item.paid ? "Цалинтай" : "Цалингүй"}</p>
              <div className="flex flex-wrap gap-1.5">{item.skills.map((skill) => <Tag key={skill}>{skill}</Tag>)}</div>
              <div className="mt-auto border-t border-(--line) pt-3">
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
            </article>
          );
        })}
      </div>
    </div>
  );
}
