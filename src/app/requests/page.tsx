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
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    try {
      const [authRes, reqRes] = await Promise.all([fetch("/api/auth"), fetch("/api/requests")]);
      const authData = (await authRes.json()) as { user: SessionUser | null };
      const reqData = (await reqRes.json()) as { requests: HelpRequest[] };
      setUser(authData.user);
      setRequests(reqData.requests);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/auth"), fetch("/api/requests")])
      .then(([authRes, reqRes]) => Promise.all([authRes.json(), reqRes.json()]))
      .then(([authData, reqData]: [{ user: SessionUser | null }, { requests: HelpRequest[] }]) => {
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
    if (res.ok) {
      await loadAll();
    }
  }

  const visibleRequests = user
    ? user.role === "skilled" && user.mentorId
      ? requests.filter((r) => r.toMentorId === user.mentorId || r.fromEmail === user.email)
      : requests.filter((r) => r.fromEmail === user.email)
    : requests;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4 dark:border-white/15">
        <div>
          <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Хүсэлтүүд</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Оюутнууд болон ур чадвартай оюутнуудын хоорондох зөвлөгөөний хүсэлт, хариу.
          </p>
        </div>
        {!user && (
          <Link
            href="/login"
            className="rounded-md bg-ufe-blue px-4 py-2 text-xs font-semibold text-white hover:bg-ufe-blue-deep"
          >
            Нэвтрэх
          </Link>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Ачааллаж байна...</p>
      ) : visibleRequests.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 p-6 text-sm text-zinc-500 dark:border-white/15">
          Одоогоор хүсэлт алга.{" "}
          <Link href="/mentors" className="text-ufe-blue underline dark:text-blue-400">
            Ур чадвартай оюутнууд
          </Link>{" "}
          хэсгээс хүсэлт илгээж болно.
        </div>
      ) : (
        <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
          {visibleRequests.map((r) => {
            const st = STATUS_LABEL[r.status];
            const canManage = user?.role === "skilled" && (!user.mentorId || user.mentorId === r.toMentorId);
            return (
              <div key={r.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-ufe-blue/10 px-2 py-0.5 font-mono text-xs font-bold text-ufe-blue dark:bg-white/10 dark:text-blue-200">
                      {r.courseCode}
                    </span>
                    <span className="text-sm font-semibold">{r.fromName}</span>
                    <span className="text-xs text-zinc-500">→ {r.toMentorName}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.text}</span>
                </div>

                <p className="text-sm text-zinc-700 dark:text-zinc-300">{r.message}</p>

                {r.reply && (
                  <p className="rounded bg-black/[.03] px-3 py-2 text-xs text-zinc-700 dark:bg-white/[.05] dark:text-zinc-300">
                    <strong className="text-ufe-blue dark:text-blue-300">Хариу:</strong> {r.reply}
                  </p>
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
