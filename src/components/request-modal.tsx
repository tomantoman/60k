"use client";

import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/db";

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
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d: { user: SessionUser | null }) => {
        if (d.user) {
          setUser(d.user);
          setFromName(d.user.name);
          setFromEmail(d.user.email);
        }
      })
      .catch(() => {});
  }, [open]);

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
          message,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Алдаа гарлаа.");
      } else {
        setDone(true);
        setMessage("");
      }
    } catch {
      setError("Сүлжээний алдаа гарлаа.");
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
            className="w-full max-w-md rounded-xl border border-black/10 bg-surface p-6 shadow-xl dark:border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ufe-blue dark:text-white">Хүсэлт илгээх</h3>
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
                  Таны хүсэлт амжилттай илгээгдлээ. &ldquo;Хүсэлтүүд&rdquo; хэсгээс хариуг шалгаарай.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-md bg-ufe-blue py-2 text-sm font-semibold text-white hover:bg-ufe-blue-deep"
                >
                  Хаах
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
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
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Асуух зүйл / зурвас
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ямар сэдэв эсвэл даалгавар дээр тусламж хэрэгтэй байгаагаа бичнэ үү..."
                    className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                  />
                </div>

                {error && <p className="text-xs text-red-600">{error}</p>}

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
