"use client";

import Link from "next/link";
import { useState } from "react";
import type { SessionUser } from "@/lib/db";

export function ApplyBuddyBox({ user }: { user: SessionUser | null }) {
  const [courses, setCourses] = useState("ISM221, APF221");
  const [bio, setBio] = useState("");
  const [status, setStatus] = useState(user?.buddyStatus ?? "none");
  const [saving, setSaving] = useState(false);

  if (!user || user.role !== "student") return null;

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "applyBuddy",
          buddyCourses: courses.split(",").map((s) => s.trim()).filter(Boolean),
          buddyBio: bio,
        }),
      });
      if (res.ok) setStatus("pending");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mb-6 rounded-lg border border-ufe-blue/25 bg-ufe-blue/[.03] p-4 dark:border-white/15 dark:bg-white/[.04]">
      {status === "pending" ? (
        <p className="text-sm font-medium text-ufe-blue dark:text-blue-300">
          Таны Buddy болох хүсэлт Админ дээр хянагдаж байна. Зөвшөөрөгдсөний дараа таны эрх автоматаар Buddy болно.
        </p>
      ) : (
        <form onSubmit={handleApply} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ufe-blue dark:text-white">Buddy болох хүсэлт илгээх</h3>
              <p className="text-xs text-zinc-500">
                Админ зөвшөөрснөөр та бусад оюутнуудад тусалж, үнэлгээгээрээ дадлагын боломж нээнэ.
              </p>
            </div>
            <Link href="/internships" className="text-xs text-ufe-blue underline dark:text-blue-300">
              Дадлагын шалгуур →
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={courses}
              onChange={(e) => setCourses(e.target.value)}
              placeholder="Туслах хичээлүүд (ж: ISM221, DBM121)"
              className="rounded-md border border-black/15 bg-surface px-3 py-1.5 text-xs dark:border-white/20"
            />
            <input
              type="text"
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Өөрийн ур чадвар, туршлагын тухай..."
              className="rounded-md border border-black/15 bg-surface px-3 py-1.5 text-xs dark:border-white/20"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-ufe-blue px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
          >
            {saving ? "Илгээж байна..." : "Buddy болох хүсэлт илгээх"}
          </button>
        </form>
      )}
    </div>
  );
}
