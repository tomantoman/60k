"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/db";

const HELP_OPTIONS = [
  "Лаборатори / Даалгавар",
  "Шалгалтад бэлдэх",
  "Код / Програм тохируулах",
  "Төслийн зөвлөгөө",
  "Ойлгогдохгүй сэдэв тайлбарлуулах",
];

interface RequestButtonProps {
  mentorId: string;
  mentorName: string;
  courses: { code: string; name: string }[];
}

export function RequestButton({ mentorId, mentorName, courses }: RequestButtonProps) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [courseCode, setCourseCode] = useState(courses[0]?.code ?? "ISM221");
  const [selectedHelps, setSelectedHelps] = useState<string[]>([HELP_OPTIONS[0]]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d: { user: SessionUser | null }) => {
        if (d.user) {
          setUser(d.user);
          setFromName(d.user.name);
          setFromEmail(d.user.email);
        }
      })
      .catch(() => {});
  }, [open]);

  function toggleHelp(option: string) {
    setSelectedHelps((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromName,
          fromEmail,
          toMentorId: mentorId,
          toMentorName: mentorName,
          courseCode,
          helpTypes: selectedHelps,
          message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Хүсэлт илгээхэд алдаа гарлаа.");
      } else {
        setDone(true);
        setMessage("");
      }
    } catch {
      setError("Холболтын алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDone(false);
          setError("");
          setOpen(true);
        }}
        className="rounded-md bg-ufe-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ufe-blue-deep"
      >
        Хүсэлт илгээх
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-black/10 bg-surface p-6 shadow-xl dark:border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ufe-blue dark:text-white">
                  Buddy-д хүсэлт илгээх
                </h3>
                <p className="text-xs text-zinc-500">Хүлээн авагч: {mentorName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            {done ? (
              <div className="space-y-4">
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-300">
                  Таны хүсэлт амжилттай илгээгдлээ!
                </p>
                <div className="flex gap-2">
                  <Link
                    href="/requests"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-md bg-ufe-blue py-2 text-center text-sm font-semibold text-white hover:bg-ufe-blue-deep"
                  >
                    Хүсэлтүүд харах
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-black/15 px-4 py-2 text-sm font-medium dark:border-white/20"
                  >
                    Хаах
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {user && (
                  <p className="rounded bg-ufe-blue/5 px-3 py-1.5 text-xs text-ufe-blue dark:bg-white/5 dark:text-blue-200">
                    Нэвтэрсэн: <strong>{user.name}</strong> ({user.email})
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      Таны нэр
                    </label>
                    <input
                      type="text"
                      required
                      value={fromName}
                      onChange={(e) => setFromName(e.target.value)}
                      placeholder="Б.Болд"
                      className="w-full rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      UFE Имэйл
                    </label>
                    <input
                      type="email"
                      required
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      placeholder="b25fa...@ufe.edu.mn"
                      className="w-full rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Хичээл
                  </label>
                  <select
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full rounded-md border border-black/15 bg-surface px-3 py-1.5 text-sm dark:border-white/20"
                  >
                    {courses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Ямар төрлийн тусламж хэрэгтэй вэ? (олон сонголттой)
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {HELP_OPTIONS.map((option) => {
                      const checked = selectedHelps.includes(option);
                      return (
                        <label
                          key={option}
                          className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors ${
                            checked
                              ? "border-ufe-blue bg-ufe-blue/5 font-medium text-ufe-blue dark:border-ufe-yellow dark:text-white"
                              : "border-black/10 hover:bg-black/[.02] dark:border-white/15"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleHelp(option)}
                            className="accent-ufe-blue"
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Нэмэлт тайлбар (заавал биш)
                  </label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Жишээ: 3-р лабораторийн SQL query дээр гацлаа..."
                    className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                  />
                </div>

                {error && <p className="text-xs font-medium text-red-600">{error}</p>}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/20"
                  >
                    Болих
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-ufe-blue px-4 py-1.5 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
                  >
                    {saving ? "Илгээж байна..." : "Илгээх"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
