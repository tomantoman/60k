"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { HelpRequest, RequestStatus, SessionUser } from "@/lib/db";

const STATUS_LABEL: Record<RequestStatus, { text: string; cls: string }> = {
  pending: { text: "Хүлээгдэж буй", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
  accepted: { text: "Зөвшөөрсөн", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300" },
  completed: { text: "Дууссан", cls: "bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-300" },
  declined: { text: "Татгалзсан", cls: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300" },
};

export default function RequestsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [filter, setFilter] = useState<"all" | RequestStatus>("all");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [fbRating, setFbRating] = useState<Record<string, number>>({});
  const [fbComment, setFbComment] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  async function refreshAll() {
    const [authRes, reqRes] = await Promise.all([fetch("/api/auth"), fetch("/api/requests")]);
    const authData = (await authRes.json()) as { user: SessionUser | null };
    const reqData = reqRes.ok ? ((await reqRes.json()) as { requests: HelpRequest[] }) : { requests: [] };
    setUser(authData.user);
    setRequests(reqData.requests);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/auth"), fetch("/api/requests")])
      .then(async ([authRes, reqRes]) => {
        const authData = (await authRes.json()) as { user: SessionUser | null };
        const reqData = reqRes.ok ? ((await reqRes.json()) as { requests: HelpRequest[] }) : { requests: [] };
        return [authData, reqData] as const;
      })
      .then(([authData, reqData]) => {
        if (!active) return;
        setUser(authData.user);
        setRequests(reqData.requests);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateReq(id: string, status: RequestStatus) {
    const reply = replies[id];
    const res = await fetch("/api/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, ...(reply !== undefined ? { reply } : {}) }),
    });
    if (res.ok) await refreshAll();
  }

  async function submitFeedback(id: string) {
    const rating = fbRating[id] ?? 5;
    const comment = fbComment[id] ?? "";
    const res = await fetch("/api/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, feedback: { rating, comment } }),
    });
    if (res.ok) await refreshAll();
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Ачааллаж байна...</p>;
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-black/10 bg-surface p-6 text-sm dark:border-white/15">
        <p className="mb-3 font-medium">
          Хүсэлтүүд нь хувийн мэдээлэл тул зөвхөн нэвтэрсэн хэрэглэгч өөрийн хүсэлтийг харна.
        </p>
        <Link href="/login" className="inline-block rounded-md bg-ufe-blue px-4 py-2 text-xs font-semibold text-white">
          Нэвтрэх
        </Link>
      </div>
    );
  }

  const visibleRequests = filter === "all" ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="space-y-6">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Миний хүсэлтүүд</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Зөвхөн танд хамаарах хүсэлтүүд, хариу болон динамик үнэлгээний систем.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Бүгд"],
            ["pending", "Хүлээгдэж буй"],
            ["accepted", "Зөвшөөрсөн"],
            ["completed", "Дууссан"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === key
                ? "bg-ufe-blue text-white"
                : "border border-black/10 bg-surface text-zinc-600 hover:bg-black/5 dark:border-white/15 dark:text-zinc-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visibleRequests.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 p-6 text-sm text-zinc-500 dark:border-white/15">
          Танд энэ төлөвт хүсэлт алга.{" "}
          {user.role === "student" && (
            <Link href="/mentors" className="text-ufe-blue underline dark:text-blue-400">
              Buddy хэсгээс хүсэлт илгээх →
            </Link>
          )}
        </div>
      ) : (
        <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
          {visibleRequests.map((r) => {
            const st = STATUS_LABEL[r.status];
            const canManage =
              user.role === "admin" ||
              (user.role === "buddy" &&
                ((user.mentorId && user.mentorId === r.toMentorId) || r.toMentorName === user.name));
            const canGiveFeedback =
              (r.status === "completed" || r.status === "accepted") &&
              !r.feedback &&
              user.email === r.fromEmail;

            return (
              <div key={r.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-ufe-blue/10 px-2 py-0.5 font-mono text-xs font-bold text-ufe-blue dark:bg-white/10 dark:text-blue-200">
                      {r.courseCode}
                    </span>
                    <span className="text-sm font-semibold">{r.fromName}</span>
                    <span className="text-xs text-zinc-500">→ Buddy: {r.toMentorName}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.text}</span>
                </div>

                {r.helpTypes?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {r.helpTypes.map((ht) => (
                      <span
                        key={ht}
                        className="rounded border border-black/10 bg-background px-2 py-0.5 text-[11px] text-zinc-600 dark:border-white/15 dark:text-zinc-300"
                      >
                        ✓ {ht}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-sm text-zinc-700 dark:text-zinc-300">{r.message}</p>

                {r.reply && (
                  <p className="rounded bg-black/[.03] px-3 py-2 text-xs text-zinc-700 dark:bg-white/[.05] dark:text-zinc-300">
                    <strong className="text-ufe-blue dark:text-blue-300">Buddy хариу:</strong> {r.reply}
                  </p>
                )}

                {r.feedback && (
                  <div className="rounded border border-amber-500/25 bg-amber-50/50 px-3 py-2 text-xs dark:bg-amber-950/20">
                    <span className="font-semibold text-amber-700 dark:text-amber-300">
                      ★ {r.feedback.rating}/5 Үнэлгээ:
                    </span>{" "}
                    <span className="text-zinc-700 dark:text-zinc-300">{r.feedback.comment || "Сэтгэгдэл үлдээсэн"}</span>
                  </div>
                )}

                {canGiveFeedback && (
                  <div className="flex flex-col gap-2 rounded-md border border-dashed border-ufe-blue/30 bg-ufe-blue/[.02] p-3 sm:flex-row sm:items-center dark:border-white/20">
                    <select
                      value={fbRating[r.id] ?? 5}
                      onChange={(e) => setFbRating((p) => ({ ...p, [r.id]: Number(e.target.value) }))}
                      className="rounded border border-black/15 bg-surface px-2 py-1 text-xs dark:border-white/20"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          ★ {n}/5
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={fbComment[r.id] ?? ""}
                      onChange={(e) => setFbComment((p) => ({ ...p, [r.id]: e.target.value }))}
                      placeholder="Buddy-ийн тусламжийн талаар сэтгэгдэл..."
                      className="flex-1 rounded border border-black/15 bg-transparent px-2.5 py-1 text-xs dark:border-white/20"
                    />
                    <button
                      type="button"
                      onClick={() => submitFeedback(r.id)}
                      className="rounded bg-ufe-blue px-3 py-1 text-xs font-semibold text-white hover:bg-ufe-blue-deep"
                    >
                      Үнэлгээ өгөх
                    </button>
                  </div>
                )}

                {canManage && (
                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={replies[r.id] ?? r.reply ?? ""}
                      onChange={(e) => setReplies((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="Хариу эсвэл уулзах цаг бичих..."
                      className="flex-1 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-xs dark:border-white/20"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateReq(r.id, "accepted")}
                        className="rounded bg-ufe-blue px-2.5 py-1.5 text-xs font-medium text-white hover:bg-ufe-blue-deep"
                      >
                        Зөвшөөрөх
                      </button>
                      <button
                        type="button"
                        onClick={() => updateReq(r.id, "completed")}
                        className="rounded bg-green-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-800"
                      >
                        Дууссан
                      </button>
                      <button
                        type="button"
                        onClick={() => updateReq(r.id, "declined")}
                        className="rounded border border-black/15 px-2.5 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/20"
                      >
                        Татгалзах
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
