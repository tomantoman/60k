"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser, UserRole } from "@/lib/db";

const DEMO_ACCOUNTS: { label: string; email: string; roleLabel: string }[] = [
  { label: "Э.Цогт-Очир", email: "b25fa1789@ufe.edu.mn", roleLabel: "Оюутан (Хүсэлт илгээгч)" },
  { label: "Б.Түвшинбаяр", email: "tuvshin@ufe.edu.mn", roleLabel: "Ур чадвартай оюутан" },
  { label: "Э.Номин-Эрдэнэ", email: "b23fa1042@ufe.edu.mn", roleLabel: "Ур чадвартай оюутан" },
];

export default function LoginPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d: { user: SessionUser | null }) => setUser(d.user))
      .catch(() => {});
  }, []);

  async function signIn(payload: { demoEmail?: string; name?: string; email?: string; role?: UserRole }) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: SessionUser; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Нэвтрэхэд алдаа гарлаа.");
      } else {
        setUser(data.user ?? null);
        router.push("/requests");
        router.refresh();
      }
    } catch {
      setError("Сүлжээний алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth", { method: "DELETE" });
    setUser(null);
    router.refresh();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Системд нэвтрэх</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Оюутан болон ур чадвартай оюутнууд хоорондоо хүсэлт илгээж, харилцах систем.
        </p>
      </div>

      {user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ufe-blue/25 bg-ufe-blue/5 p-4 dark:border-white/15 dark:bg-white/5">
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-zinc-500">
              {user.email} · {user.role === "skilled" ? "Ур чадвартай оюутан" : "Оюутан"}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-md border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/20"
          >
            Гарах
          </button>
        </div>
      )}

      <div className="rounded-lg border border-black/10 bg-surface p-5 dark:border-white/15">
        <h2 className="mb-3 text-sm font-semibold text-ufe-blue dark:text-white">Туршилтын эрхээр шууд нэвтрэх</h2>
        <div className="divide-y divide-black/10 rounded-md border border-black/10 dark:divide-white/10 dark:border-white/15">
          {DEMO_ACCOUNTS.map((acc) => (
            <div key={acc.email} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div>
                <p className="text-sm font-medium">{acc.label}</p>
                <p className="text-xs text-zinc-500">
                  {acc.email} · {acc.roleLabel}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => signIn({ demoEmail: acc.email })}
                className="rounded-md bg-ufe-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
              >
                Нэвтрэх
              </button>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          signIn({ name, email, role });
        }}
        className="space-y-4 rounded-lg border border-black/10 bg-surface p-5 dark:border-white/15"
      >
        <h2 className="text-sm font-semibold text-ufe-blue dark:text-white">UFE имэйлээр нэвтрэх</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Нэр</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Жишээ: Б.Анужин"
              className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">UFE Имэйл</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="b25fa...@ufe.edu.mn"
              className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Төрөл</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-md border border-black/15 bg-surface px-3 py-2 text-sm dark:border-white/20"
          >
            <option value="student">Оюутан (Зөвлөгөө авах)</option>
            <option value="skilled">Ур чадвартай оюутан (Хүсэлт хүлээн авах)</option>
          </select>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-ufe-blue px-4 py-2 text-sm font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
        >
          {loading ? "Нэвтэрч байна..." : "Нэвтрэх"}
        </button>
      </form>
    </div>
  );
}
