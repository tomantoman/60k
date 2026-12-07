"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/db";

const DEMO_ACCOUNTS: { label: string; email: string; password: string; roleLabel: string }[] = [
  { label: "Э.Цогт-Очир", email: "b25fa1789@ufe.edu.mn", password: "1234", roleLabel: "Оюутан" },
  { label: "Б.Түвшинбаяр", email: "tuvshin@ufe.edu.mn", password: "1234", roleLabel: "Buddy (m-tuvshin)" },
  { label: "Э.Номин-Эрдэнэ", email: "b23fa1042@ufe.edu.mn", password: "1234", roleLabel: "Buddy (m-nomin)" },
  { label: "Г.ЭРДЭНЭЦЭЦЭГ", email: "erdenetsetseg.g@ufe.edu.mn", password: "1234", roleLabel: "Багш" },
  { label: "ISMD Админ", email: "admin@ufe.edu.mn", password: "admin123", roleLabel: "Системийн Админ" },
];

export default function LoginPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState(19);
  const [year, setYear] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d: { user: SessionUser | null }) => setUser(d.user))
      .catch(() => {});
  }, []);

  async function submitAuth(payload: Record<string, unknown>) {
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
        router.push("/");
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
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Системд нэвтрэх</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Оюутан, Buddy, Багш болон Админ эрхээр нэвтэрнэ үү.
        </p>
      </div>

      {user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ufe-blue/25 bg-ufe-blue/5 p-4 dark:border-white/15 dark:bg-white/5">
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-zinc-500">
              {user.email} · {user.role}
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

      {/* Placeholder logins for quick testing */}
      <div className="rounded-lg border border-black/10 bg-surface p-5 dark:border-white/15">
        <h2 className="mb-3 text-sm font-semibold text-ufe-blue dark:text-white">
          Туршилтын эрхүүд (Шууд нэвтрэх)
        </h2>
        <div className="divide-y divide-black/10 rounded-md border border-black/10 dark:divide-white/10 dark:border-white/15">
          {DEMO_ACCOUNTS.map((acc) => (
            <div key={acc.email} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
              <div>
                <p className="text-sm font-medium">
                  {acc.label} <span className="text-xs text-zinc-500">({acc.roleLabel})</span>
                </p>
                <p className="font-mono text-xs text-zinc-500">
                  {acc.email} · нууц үг: {acc.password}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitAuth({ action: "demo", email: acc.email })}
                className="rounded-md bg-ufe-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
              >
                Нэвтрэх
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Password Login / Register */}
      <div className="rounded-lg border border-black/10 bg-surface p-5 dark:border-white/15">
        <div className="mb-4 flex gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "login" ? "bg-ufe-blue text-white" : "text-zinc-600 hover:bg-black/5 dark:text-zinc-400"
            }`}
          >
            Нууц үгээр нэвтрэх
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "register" ? "bg-ufe-blue text-white" : "text-zinc-600 hover:bg-black/5 dark:text-zinc-400"
            }`}
          >
            Шинэ оюутан бүртгүүлэх
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitAuth(
              mode === "login"
                ? { action: "login", email, password }
                : { action: "register", name, email, password, age, year }
            );
          }}
          className="space-y-3"
        >
          {mode === "register" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Нэр</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Б.Болд"
                  className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Нас</label>
                <input
                  type="number"
                  min={16}
                  max={40}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Курс</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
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
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Нууц үг</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
              />
            </div>
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-ufe-blue px-4 py-2 text-sm font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
          >
            {loading ? "Түр хүлээнэ үү..." : mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}
          </button>
        </form>
      </div>
    </div>
  );
}
