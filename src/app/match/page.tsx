"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionUser, StudyProfile } from "@/lib/db";

export default function MatchPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profiles, setProfiles] = useState<StudyProfile[]>([]);
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [myCourses, setMyCourses] = useState("ISM221, DBM121");
  const [studyStyle, setStudyStyle] = useState("Оройн цагаар хамт даалгавар хийх");
  const [goal, setGoal] = useState("Шалгалтад хамт бэлдэх");
  const [showForm, setShowForm] = useState(false);

  async function refresh(email?: string) {
    const res = await fetch(`/api/match${email ? `?email=${encodeURIComponent(email)}` : ""}`);
    const data = (await res.json()) as { profiles: StudyProfile[] };
    setProfiles(data.profiles);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d: { user: SessionUser | null }) => {
        if (!active) return;
        setUser(d.user);
        return fetch(`/api/match${d.user ? `?email=${encodeURIComponent(d.user.email)}` : ""}`);
      })
      .then((r) => (r ? r.json() : { profiles: [] }))
      .then((d: { profiles: StudyProfile[] }) => {
        if (active) setProfiles(d.profiles);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function toggleMatch(targetId: string) {
    if (!user) return;
    await fetch("/api/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "match", userEmail: user.email, targetId }),
    });
    await refresh(user.email);
  }

  async function registerProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    await fetch("/api/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "registerProfile",
        profile: {
          name: user.name,
          email: user.email,
          age: user.age ?? 19,
          year: user.year ?? 2,
          courses: myCourses.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean),
          studyStyle,
          goal,
        },
      }),
    });
    setShowForm(false);
    await refresh(user.email);
  }

  const allCourses = Array.from(new Set(profiles.flatMap((p) => p.courses))).sort();
  const filtered = courseFilter === "ALL" ? profiles : profiles.filter((p) => p.courses.includes(courseFilter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4 dark:border-white/15">
        <div>
          <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Хамт суралцах (Study Match)</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Ижил нас, курс болон ижил хичээл үзэж буй оюутнуудтай хамт суралцах баг бүрдүүлээрэй.
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-md bg-ufe-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-ufe-blue-deep"
          >
            {showForm ? "Хаах" : "+ Өөрийн профайл нэмэх"}
          </button>
        ) : (
          <Link href="/login" className="rounded-md bg-ufe-blue px-3.5 py-2 text-xs font-semibold text-white">
            Нэвтрэх
          </Link>
        )}
      </div>

      {showForm && user && (
        <form
          onSubmit={registerProfile}
          className="space-y-3 rounded-lg border border-ufe-blue/25 bg-surface p-4 dark:border-white/15"
        >
          <h2 className="text-sm font-bold text-ufe-blue dark:text-white">Суралцах профайл үүсгэх</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={myCourses}
              onChange={(e) => setMyCourses(e.target.value)}
              placeholder="Хичээлүүд (ж: ISM221, DBM121)"
              className="rounded border border-black/15 bg-transparent px-3 py-1.5 text-xs dark:border-white/20"
            />
            <input
              type="text"
              value={studyStyle}
              onChange={(e) => setStudyStyle(e.target.value)}
              placeholder="Суралцах хэв маяг"
              className="rounded border border-black/15 bg-transparent px-3 py-1.5 text-xs dark:border-white/20"
            />
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Зорилго"
              className="rounded border border-black/15 bg-transparent px-3 py-1.5 text-xs dark:border-white/20"
            />
          </div>
          <button type="submit" className="rounded bg-ufe-blue px-3.5 py-1.5 text-xs font-semibold text-white">
            Хадгалах
          </button>
        </form>
      )}

      {/* Course filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCourseFilter("ALL")}
          className={`rounded-md px-3 py-1 text-xs font-medium ${
            courseFilter === "ALL" ? "bg-ufe-blue text-white" : "border border-black/10 bg-surface dark:border-white/15"
          }`}
        >
          Бүгд
        </button>
        {allCourses.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCourseFilter(c)}
            className={`rounded-md px-3 py-1 font-mono text-xs font-medium ${
              courseFilter === c ? "bg-ufe-blue text-white" : "border border-black/10 bg-surface dark:border-white/15"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
        {filtered.map((p) => (
          <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ufe-blue dark:text-white">{p.name}</span>
                <span className="text-xs text-zinc-500">
                  {p.age} нас · {p.year}-р курс · {p.program}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                <strong>Хэв маяг:</strong> {p.studyStyle}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                <strong>Зорилго:</strong> {p.goal}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {p.courses.map((c) => (
                  <span
                    key={c}
                    className="rounded bg-ufe-blue/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-ufe-blue dark:bg-white/10 dark:text-blue-200"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => toggleMatch(p.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      p.matchedByMe
                        ? "bg-green-700 text-white"
                        : "bg-ufe-blue text-white hover:bg-ufe-blue-deep"
                    }`}
                  >
                    {p.matchedByMe ? "✓ Хамтрагч болсон" : "Хамт суралцах"}
                  </button>
                  {p.matchedByMe && (
                    <Link
                      href={`/chat?channel=${encodeURIComponent(`dm:${p.email}`)}`}
                      className="rounded-md border border-ufe-blue px-3 py-1.5 text-xs font-semibold text-ufe-blue hover:bg-ufe-blue/5 dark:border-blue-400 dark:text-blue-300"
                    >
                      Чатлах
                    </Link>
                  )}
                </>
              ) : (
                <Link href="/login" className="text-xs text-ufe-blue underline">
                  Нэвтэрч холбогдох
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
