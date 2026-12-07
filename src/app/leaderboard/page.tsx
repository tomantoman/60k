"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, FlairBadges } from "@/components/avatar";
import { refreshFlair } from "@/components/flair-provider";
import { notify } from "@/components/portal-feedback";
import { PageHeader } from "@/components/ui";
import { formatMinutes, PERIOD_LABEL, type LeaderboardRow, type StudyPeriod } from "@/lib/study";

type MyLog = { id: string; minutes: number; courseCode?: string; note?: string; date: string };
type Data = { rows: LeaderboardRow[]; mine: MyLog[]; canLog: boolean; today: string; minDate: string };
const MEDAL = ["🥇", "🥈", "🥉"];
const PODIUM_ORDER = [1, 0, 2]; // 2nd, 1st, 3rd
const PODIUM_HEIGHT = ["h-28", "h-20", "h-14"];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<StudyPeriod>("week");
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/study?period=" + period).then((res) => res.json())
      .then((next: Data) => { if (active) setData(next); })
      .catch(() => { if (active) setError("Ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, [period, revision]);

  async function send(method: "POST" | "DELETE", body: object, success: string) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/study", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json()).error);
      setRevision((r) => r + 1); refreshFlair(); notify(success);
      return true;
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Алдаа гарлаа."); return false; }
    finally { setBusy(false); }
  }

  async function log(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const minutes = Number(fields.get("hours") || 0) * 60 + Number(fields.get("minutes") || 0);
    if (await send("POST", { minutes, date: fields.get("date"), courseCode: fields.get("courseCode"), note: fields.get("note") }, "Цаг бүртгэгдлээ.")) form.reset();
  }

  const rows = data?.rows ?? [];
  const me = rows.find((row) => row.isMe);
  const top = rows.slice(0, 3);

  return (
    <div className="portal-enter space-y-5">
      <PageHeader title="Тэргүүлэгчид" subtitle="Хэн хамгийн их хичээллэж байна вэ? Цагаа бүртгэж, медаль аваарай." />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Хугацаа">
        {(Object.keys(PERIOD_LABEL) as StudyPeriod[]).map((p) => (
          <button key={p} type="button" className="buddy-chip" aria-pressed={period === p} onClick={() => setPeriod(p)}>{PERIOD_LABEL[p]}</button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {!data && !error && <p role="status">Ачааллаж байна…</p>}
      {data && !rows.length && <p className="portal-panel p-5 text-sm text-(--muted)">Энэ хугацаанд бүртгэл алга. Эхнийх нь болоорой!</p>}

      {top.length > 0 && (
        <section className="portal-panel px-3 pt-8 pb-0 sm:px-6" aria-label="Шилдэг 3">
          <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {PODIUM_ORDER.map((index) => {
              const row = top[index];
              if (!row) return <div key={index} />;
              return (
                <div key={row.userId} className="flex flex-col items-center gap-1.5 text-center">
                  <Avatar name={row.name} size={index === 0 ? "lg" : "md"} />
                  <p className="line-clamp-2 text-xs font-bold sm:text-sm">{row.name}</p>
                  <p className="text-xs text-(--muted)">{formatMinutes(row.minutes)}</p>
                  <div className={`flex w-full items-start justify-center rounded-t-lg pt-2 text-2xl ${PODIUM_HEIGHT[index]} ${index === 0 ? "bg-amber-200/70 dark:bg-amber-400/25" : index === 1 ? "bg-slate-200 dark:bg-slate-400/20" : "bg-orange-200/60 dark:bg-orange-400/20"}`}>
                    {MEDAL[row.rank - 1] ?? row.rank}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {rows.length > 0 && (
        <ol className="portal-panel divide-y divide-(--line)">
          {rows.map((row) => (
            <li key={row.userId} className={"flex items-center gap-3 px-4 py-3 " + (row.isMe ? "bg-(--ufe-blue)/8" : "")}>
              <span className="w-7 text-center font-bold tabular-nums text-(--muted)">{MEDAL[row.rank - 1] ?? row.rank}</span>
              <Avatar name={row.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold">{row.name} {row.isMe && <span className="text-xs text-(--muted)">(та)</span>} <FlairBadges name={row.name} /></p>
                <p className="text-xs text-(--muted)">{row.days} өдөр хичээллэсэн</p>
              </div>
              <span className="text-sm font-bold tabular-nums">{formatMinutes(row.minutes)}</span>
            </li>
          ))}
        </ol>
      )}

      {data?.canLog ? (
        <section className="portal-panel space-y-4 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">Хичээллэсэн цагаа бүртгэх</h2>
            {me && <p className="text-xs text-(--muted)">Таны байр: <strong className="text-(--foreground)">{me.rank}</strong> · {formatMinutes(me.minutes)}</p>}
          </div>
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_1fr]" onSubmit={log}>
            <label className="portal-field">Цаг <input name="hours" type="number" min={0} max={12} defaultValue={1} required /></label>
            <label className="portal-field">Минут <input name="minutes" type="number" min={0} max={59} step={5} defaultValue={0} /></label>
            <label className="portal-field">Өдөр <input name="date" type="date" min={data.minDate} max={data.today} defaultValue={data.today} required /></label>
            <label className="portal-field">Хичээл <input name="courseCode" maxLength={24} placeholder="ж: APF221" /></label>
            <label className="portal-field sm:col-span-3">Тэмдэглэл (заавал биш) <input name="note" maxLength={200} placeholder="Юу хийсэн бэ?" /></label>
            <button className="portal-primary-button self-end" disabled={busy}>Бүртгэх</button>
          </form>
          <p className="text-xs text-(--muted)">Итгэлцэл дээр суурилсан: нэг удаад 12 цаг, өдөрт 16 цаг хүртэл, сүүлийн 7 хоногийн цагийг бүртгэнэ.</p>
          {data.mine.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Миний сүүлийн бүртгэлүүд</h3>
              <ul className="divide-y divide-(--line) text-sm">
                {data.mine.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="w-24 text-xs text-(--muted)">{item.date}</span>
                    <span className="font-semibold">{formatMinutes(item.minutes)}</span>
                    {item.courseCode && <span className="font-mono text-xs">{item.courseCode}</span>}
                    <span className="min-w-0 flex-1 truncate text-xs text-(--muted)">{item.note}</span>
                    <button type="button" className="text-xs font-semibold text-(--muted) hover:underline" disabled={busy}
                      onClick={() => send("DELETE", { id: item.id }, "Бүртгэл устлаа.")}>Устгах</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : data && (
        <p className="portal-panel p-4 text-sm text-(--muted)">
          {rows.length ? "Оюутан болон Buddy эрхээр нэвтэрч цагаа бүртгэнэ." : ""} <Link href="/login" className="font-semibold text-(--ufe-blue) underline">Нэвтрэх</Link>
        </p>
      )}
    </div>
  );
}
