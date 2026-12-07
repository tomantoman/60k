"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/db";

interface AdminStats {
  totalUsers: number;
  pendingBuddies: number;
  totalRequests: number;
  totalProjects: number;
  totalInternships: number;
}

export default function AdminPage() {
  const [me, setMe] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<SessionUser[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin");
    if (!res.ok) return;
    const data = (await res.json()) as { users: SessionUser[]; stats: AdminStats };
    setUsers(data.users);
    setStats(data.stats);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/auth").then((r) => r.json()), fetch("/api/admin")]).then(
      async ([authData, res]: [{ user: SessionUser | null }, Response]) => {
        const adminData = res.ok ? (await res.json()) as { users: SessionUser[]; stats: AdminStats } : null;
        if (!active) return;
        setMe(authData.user);
        if (adminData) {
          setUsers(adminData.users);
          setStats(adminData.stats);
        }
      }
    ).catch(() => {}).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function decide(userId: string, decision: "approved" | "rejected") {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, decision }),
    });
    if (res.ok) await refresh();
  }

  if (loading) return <p role="status">Ачааллаж байна...</p>;

  if (me?.role !== "admin") {
    return (
      <div className="rounded-lg border border-black/10 bg-surface p-6 text-sm dark:border-white/15">
        Зөвхөн Админ эрхтэй хэрэглэгч энэ хуудсанд хандах боломжтой.{" "}
        <Link href="/login" className="text-ufe-blue underline">
          Админаар нэвтрэх
        </Link>
      </div>
    );
  }

  const pending = users.filter((u) => u.buddyStatus === "pending");

  return (
    <div className="space-y-6">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Админ самбар</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Оюутнуудын Buddy болох хүсэлтийг зөвшөөрөх, системийн ерөнхий хяналт.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
            <div className="text-xl font-bold text-ufe-blue dark:text-white">{stats.totalUsers}</div>
            <div className="text-xs text-zinc-500">Хэрэглэгч</div>
          </div>
          <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
            <div className="text-xl font-bold text-amber-600">{stats.pendingBuddies}</div>
            <div className="text-xs text-zinc-500">Buddy хүсэлт</div>
          </div>
          <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
            <div className="text-xl font-bold text-ufe-blue dark:text-white">{stats.totalRequests}</div>
            <div className="text-xs text-zinc-500">Тусламжийн хүсэлт</div>
          </div>
          <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
            <div className="text-xl font-bold text-ufe-blue dark:text-white">{stats.totalProjects}</div>
            <div className="text-xs text-zinc-500">Төслийн сан</div>
          </div>
          <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
            <div className="text-xl font-bold text-ufe-blue dark:text-white">{stats.totalInternships}</div>
            <div className="text-xs text-zinc-500">Дадлага</div>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ufe-blue dark:text-white">Buddy болох хүсэлтүүд</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-zinc-500">Хүлээгдэж буй хүсэлт алга.</p>
        ) : (
          <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
            {pending.map((u) => (
              <div key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{u.name} <span className="text-xs text-zinc-500">({u.email})</span></p>
                  {u.buddyBio && <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{u.buddyBio}</p>}
                  {u.buddyCourses && u.buddyCourses.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {u.buddyCourses.map((c) => (
                        <span key={c} className="rounded bg-ufe-blue/10 px-2 py-0.5 font-mono text-xs text-ufe-blue">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => decide(u.id, "approved")}
                    className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
                  >
                    Зөвшөөрөх
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(u.id, "rejected")}
                    className="rounded-md border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/20"
                  >
                    Татгалзах
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
