"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionUser } from "@/lib/db";

const QUICK_DEMOS: { label: string; email: string; role: string }[] = [
  { label: "Э.Цогт-Очир", email: "b25fa1789@ufe.edu.mn", role: "Оюутан" },
  { label: "Б.Түвшинбаяр", email: "tuvshin@ufe.edu.mn", role: "Buddy" },
  { label: "Э.Номин-Эрдэнэ", email: "b23fa1042@ufe.edu.mn", role: "Buddy" },
  { label: "Г.ЭРДЭНЭЦЭЦЭГ", email: "erdenetsetseg.g@ufe.edu.mn", role: "Багш" },
  { label: "ISMD Админ", email: "admin@ufe.edu.mn", role: "Админ" },
];

export function LoginPanel({ landing = false }: { landing?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [age, setAge] = useState(19);
  const [year, setYear] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Холболтын алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={landing ? "mx-auto max-w-xl py-4" : "max-w-xl"}>
      <div className="mb-6 border-b border-ufe-blue/15 pb-4 dark:border-white/15">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 items-center justify-center rounded bg-ufe-blue px-2.5 text-xs font-bold text-white">
            UFE
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-ufe-blue dark:text-white">
            ISM Portal — Нэвтрэх
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          Өөрийн UFE имэйл болон нууц үгээр нэвтэрч хичээл, Buddy, чат болон төслийн санд хандана уу.
        </p>
      </div>

      <div className="rounded-xl border border-black/10 bg-surface p-6 shadow-xs dark:border-white/15">
        <div className="mb-5 flex gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "login"
                ? "bg-ufe-blue text-white"
                : "text-zinc-600 hover:bg-black/5 dark:text-zinc-400"
            }`}
          >
            Нэвтрэх
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "register"
                ? "bg-ufe-blue text-white"
                : "text-zinc-600 hover:bg-black/5 dark:text-zinc-400"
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
          className="space-y-4"
        >
          {mode === "register" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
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

          <div className="relative">
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              UFE Имэйл
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="b25fa...@ufe.edu.mn"
              autoComplete={mode === "login" ? "username" : "email"}
              className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
            />
          </div>

          {/* Password with show/hide */}
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Нууц үг</label>
            <div className="flex gap-2">
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={mode === "register" ? 8 : undefined}
                maxLength={128}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="flex-1 rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="rounded-md border border-black/15 px-3 text-xs text-zinc-600 hover:bg-black/5 dark:border-white/20 dark:text-zinc-300"
              >
                {showPw ? "Нуух" : "Харах"}
              </button>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-ufe-blue py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ufe-blue-deep disabled:opacity-50"
          >
            {loading ? "Түр хүлээнэ үү..." : mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}
          </button>
        </form>

        {process.env.NODE_ENV === "development" && (
        <div className="mt-6 border-t border-black/10 pt-4 dark:border-white/10">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Туршилтын эрхээр шууд нэвтрэх (Нууц үг: 1234 / admin123)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DEMOS.map((d) => (
              <button
                key={d.email}
                type="button"
                disabled={loading}
                onClick={() => submitAuth({ action: "demo", email: d.email })}
                className="rounded-md border border-black/10 bg-background px-2.5 py-1.5 text-xs hover:border-ufe-blue hover:text-ufe-blue dark:border-white/15 dark:hover:border-ufe-yellow dark:hover:text-ufe-yellow"
              >
                {d.label} <span className="text-zinc-500">({d.role})</span>
              </button>
            ))}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
