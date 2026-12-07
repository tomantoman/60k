"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icon";
import type { SessionUser } from "@/lib/db";

const QUICK_DEMOS: { label: string; email: string; role: string }[] = [
  { label: "Э.Цогт-Очир", email: "b25fa1789@ufe.edu.mn", role: "Оюутан" },
  { label: "Б.Түвшинбаяр", email: "tuvshin@ufe.edu.mn", role: "Buddy" },
  { label: "Э.Номин-Эрдэнэ", email: "b23fa1042@ufe.edu.mn", role: "Buddy" },
  { label: "Г.ЭРДЭНЭЦЭЦЭГ", email: "erdenetsetseg.g@ufe.edu.mn", role: "Багш" },
  { label: "ISMD Админ", email: "admin@ufe.edu.mn", role: "Админ" },
];

export function LoginPanel({ embedded = false, showDemo = false }: { embedded?: boolean; showDemo?: boolean }) {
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
      } else if (payload.action === "demo") {
        window.location.replace("/");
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


  const title = mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх";
  const Heading = embedded ? "h2" : "h1";

  return (
    <section className="portal-panel portal-auth" aria-labelledby="auth-title">
      <Heading id="auth-title" className="portal-auth-title">{title}</Heading>
      <div className="portal-auth-modes" role="group" aria-label="Нэвтрэх эсвэл бүртгүүлэх">
        <button type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setError(""); }}>
          Нэвтрэх
        </button>
        <button type="button" aria-pressed={mode === "register"} onClick={() => { setMode("register"); setError(""); }}>
          Бүртгүүлэх
        </button>
      </div>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          submitAuth(mode === "login"
            ? { action: "login", email, password }
            : { action: "register", name, email, password, age, year });
        }}
      >
        {mode === "register" && (
          <>
            <label className="portal-field">
              Нэр
              <input name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="portal-field">
                Нас
                <input name="age" type="number" min={16} max={40} value={age} onChange={(event) => setAge(Number(event.target.value))} />
              </label>
              <label className="portal-field">
                Курс
                <input name="year" type="number" min={1} max={6} value={year} onChange={(event) => setYear(Number(event.target.value))} />
              </label>
            </div>
          </>
        )}
        <label className="portal-field">
          UFE имэйл
          <input name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)}
            placeholder="name@ufe.edu.mn" autoComplete={mode === "login" ? "username" : "email"} />
        </label>
        <div>
          <label className="portal-field" htmlFor="portal-password">Нууц үг</label>
          <div className="portal-field mt-1 grid-cols-[minmax(0,1fr)_auto] items-center">
            <input id="portal-password" name="password" type={showPw ? "text" : "password"}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required minLength={mode === "register" ? 8 : undefined} maxLength={128}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="h-full rounded-lg border border-(--line) px-2.5 hover:bg-(--pale-blue)"
              aria-controls="portal-password" onClick={() => setShowPw(!showPw)}>
              {showPw ? "Нуух" : "Харах"}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className="portal-submit">
          {loading ? "Түр хүлээнэ үү…" : title}<Icon name="arrow" className="size-4" />
        </button>
      </form>
      {showDemo && (
        <div className="portal-demo" role="group" aria-labelledby="demo-heading">
          <p id="demo-heading" className="font-semibold text-(--muted)">Туршилтын эрх</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_DEMOS.map((demo) => (
              <button key={demo.email} type="button" disabled={loading} onClick={() => submitAuth({ action: "demo", email: demo.email })}>
                {demo.label} · {demo.role}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
