"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ChatMessage, SessionUser } from "@/lib/db";

const CHANNELS = [
  { id: "group:ISM-General", label: "# ISM Ерөнхий бүлэг", type: "Бүлэг" },
  { id: "group:ISM221", label: "# ISM221 Судалгаа", type: "Бүлэг" },
  { id: "group:DBM121", label: "# DBM121 Өгөгдлийн сан", type: "Бүлэг" },
  { id: "group:APF221", label: "# APF221 Алгоритм", type: "Бүлэг" },
  { id: "dm:tuvshin@ufe.edu.mn", label: "@ Б.Түвшинбаяр (Buddy)", type: "Чат" },
  { id: "dm:b23fa1042@ufe.edu.mn", label: "@ Э.Номин-Эрдэнэ (Buddy)", type: "Чат" },
  { id: "dm:b25fa1412@ufe.edu.mn", label: "@ М.Сарнай (Study Match)", type: "Чат" },
];

export default function ChatPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [channelId, setChannelId] = useState(CHANNELS[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  async function loadMessages(ch: string) {
    const res = await fetch(`/api/chat?channelId=${encodeURIComponent(ch)}`);
    const data = (await res.json()) as { messages: ChatMessage[] };
    setMessages(data.messages);
  }

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const initialChannel = params.get("channel") || CHANNELS[0].id;

    Promise.all([
      fetch("/api/auth").then((r) => r.json()),
      fetch(`/api/chat?channelId=${encodeURIComponent(initialChannel)}`).then((r) => r.json()),
    ]).then(([authData, chatData]: [{ user: SessionUser | null }, { messages: ChatMessage[] }]) => {
      if (!active) return;
      setChannelId(initialChannel);
      setUser(authData.user);
      setMessages(chatData.messages);
    });
    return () => {
      active = false;
    };
  }, []);

  async function selectChannel(ch: string) {
    setChannelId(ch);
    await loadMessages(ch);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelId,
          senderName: user.name,
          senderEmail: user.email,
          senderRole: user.role,
          text,
        }),
      });
      if (res.ok) {
        setText("");
        await loadMessages(channelId);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Чат & Бүлэг</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Хичээлийн бүлгийн хэлэлцүүлэг болон Buddy / Study Match ганцаарчилсан чат.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Channels list */}
        <div className="rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
          <p className="mb-2 px-2 text-xs font-semibold uppercase text-zinc-500">Сувгууд</p>
          <ul className="space-y-1">
            {CHANNELS.map((ch) => (
              <li key={ch.id}>
                <button
                  type="button"
                  onClick={() => selectChannel(ch.id)}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-medium ${
                    channelId === ch.id
                      ? "bg-ufe-blue text-white"
                      : "text-zinc-700 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                  }`}
                >
                  <span className="truncate">{ch.label}</span>
                  <span className="ml-2 text-[10px] opacity-75">{ch.type}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Chat window */}
        <div className="flex h-[520px] flex-col rounded-lg border border-black/10 bg-surface dark:border-white/15">
          <div className="border-b border-black/10 px-4 py-3 text-sm font-semibold text-ufe-blue dark:border-white/10 dark:text-white">
            {CHANNELS.find((c) => c.id === channelId)?.label ?? channelId}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <p className="text-xs text-zinc-500">Одоогоор зурвас алга. Эхний зурвасаа бичээрэй!</p>
            ) : (
              messages.map((m) => {
                const mine = user?.email === m.senderEmail;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                    <span className="mb-0.5 text-[11px] text-zinc-500">
                      {m.senderName} ({m.senderRole})
                    </span>
                    <div
                      className={`max-w-[80%] rounded-lg px-3.5 py-2 text-sm ${
                        mine
                          ? "bg-ufe-blue text-white"
                          : "bg-black/[.05] text-zinc-800 dark:bg-white/[.08] dark:text-zinc-200"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-black/10 p-3 dark:border-white/10">
            {user ? (
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Зурвас бичих..."
                  className="flex-1 rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-md bg-ufe-blue px-4 py-2 text-xs font-semibold text-white hover:bg-ufe-blue-deep disabled:opacity-50"
                >
                  Илгээх
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Чат бичихийн тулд нэвтэрнэ үү.</span>
                <Link href="/login" className="rounded bg-ufe-blue px-3 py-1.5 font-semibold text-white">
                  Нэвтрэх
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
