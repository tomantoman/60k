"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ChatMessage, SessionUser, UserRole } from "@/lib/db";

const GROUP_CHANNELS = [
  { id: "group:ISM-General", label: "# ISM Ерөнхий" },
  { id: "group:ISM221", label: "# ISM221" },
  { id: "group:DBM121", label: "# DBM121" },
  { id: "group:APF221", label: "# APF221" },
];

interface DmPeer {
  email: string;
  name: string;
  role: UserRole;
  channelId: string;
}

interface DirectoryEntry {
  name: string;
  email: string;
  role: UserRole;
}

function makeDmId(emailA: string, emailB: string) {
  const [a, b] = [emailA.toLowerCase(), emailB.toLowerCase()].sort();
  return `dm:${a}__${b}`;
}

export default function ChatPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [directory, setDirectory] = useState<DirectoryEntry[]>([]);
  const [dmPeers, setDmPeers] = useState<DmPeer[]>([]);
  const [channelId, setChannelId] = useState(GROUP_CHANNELS[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peerQuery, setPeerQuery] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadChannel(ch: string) {
    const res = await fetch(`/api/chat?channelId=${encodeURIComponent(ch)}`);
    if (!res.ok) return;
    const data = (await res.json()) as { messages: ChatMessage[]; dmPeers: DmPeer[] };
    setMessages(data.messages);
    if (data.dmPeers) setDmPeers(data.dmPeers);
  }

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const dmTarget = params.get("dm");
    const rawChannel = params.get("channel");

    fetch("/api/auth?suggest=1")
      .then((r) => r.json())
      .then(async (authData: { user: SessionUser | null; directory?: DirectoryEntry[] }) => {
        if (!active) return;
        setUser(authData.user);
        if (authData.directory) setDirectory(authData.directory);
        if (!authData.user) {
          setLoading(false);
          return;
        }
        const initialCh = dmTarget
          ? makeDmId(authData.user.email, dmTarget)
          : rawChannel || GROUP_CHANNELS[0].id;
        setChannelId(initialCh);
        await loadChannel(initialCh);
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const peerSuggestions = useMemo(() => {
    const q = peerQuery.trim().toLowerCase();
    if (!q || !user) return [];
    return directory
      .filter((u) => u.email !== user.email && (u.email.includes(q) || u.name.toLowerCase().includes(q)))
      .slice(0, 5);
  }, [directory, peerQuery, user]);

  async function selectChannel(ch: string) {
    setChannelId(ch);
    await loadChannel(ch);
  }

  async function startDmWith(peer: DirectoryEntry) {
    if (!user) return;
    const ch = makeDmId(user.email, peer.email);
    setPeerQuery("");
    if (!dmPeers.some((p) => p.channelId === ch)) {
      setDmPeers((prev) => [...prev, { ...peer, channelId: ch }]);
    }
    await selectChannel(ch);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId, text }),
      });
      if (res.ok) {
        setText("");
        await loadChannel(channelId);
      }
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Ачааллаж байна...</p>;
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-black/10 bg-surface p-6 text-sm dark:border-white/15">
        <p className="mb-3 font-medium">Чат болон бүлгийн хэлэлцүүлэг зөвхөн нэвтэрсэн хэрэглэгчдэд харагдана.</p>
        <Link href="/login" className="inline-block rounded-md bg-ufe-blue px-4 py-2 text-xs font-semibold text-white">
          Нэвтрэх
        </Link>
      </div>
    );
  }

  const activeTitle =
    GROUP_CHANNELS.find((c) => c.id === channelId)?.label ??
    dmPeers.find((p) => p.channelId === channelId)?.name ??
    channelId.replace("dm:", "");

  return (
    <div className="space-y-4">
      <div className="border-b border-black/10 pb-4 dark:border-white/15">
        <h1 className="text-2xl font-bold text-ufe-blue dark:text-white">Чат & Бүлэг</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Хичээлийн бүлгийн хэлэлцүүлэг болон хувийн ганцаарчилсан чат.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        {/* Channels & New DM sidebar */}
        <div className="space-y-4 rounded-lg border border-black/10 bg-surface p-3 dark:border-white/15">
          <div>
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase text-zinc-500">Хичээлийн бүлгүүд</p>
            <ul className="space-y-1">
              {GROUP_CHANNELS.map((ch) => (
                <li key={ch.id}>
                  <button
                    type="button"
                    onClick={() => selectChannel(ch.id)}
                    className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs font-medium ${
                      channelId === ch.id
                        ? "bg-ufe-blue text-white"
                        : "text-zinc-700 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                    }`}
                  >
                    {ch.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-black/10 pt-3 dark:border-white/10">
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase text-zinc-500">Хувийн чат (DM)</p>
            <div className="relative mb-2">
              <input
                type="text"
                value={peerQuery}
                onChange={(e) => setPeerQuery(e.target.value)}
                placeholder="Имэйл эсвэл нэрээр хайх..."
                className="w-full rounded-md border border-black/15 bg-transparent px-2.5 py-1.5 text-xs dark:border-white/20"
              />
              {peerSuggestions.length > 0 && (
                <div className="absolute z-20 mt-1 w-full rounded-md border border-black/15 bg-surface shadow-lg dark:border-white/20">
                  {peerSuggestions.map((p) => (
                    <button
                      key={p.email}
                      type="button"
                      onClick={() => startDmWith(p)}
                      className="block w-full px-2.5 py-1.5 text-left text-xs hover:bg-ufe-blue/10"
                    >
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[10px] text-zinc-500">{p.email}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {dmPeers.length === 0 ? (
              <p className="px-2 text-[11px] text-zinc-400">Дээрх хайлтаар хүссэн хүнтэйгээ чат эхлүүлээрэй.</p>
            ) : (
              <ul className="space-y-1">
                {dmPeers.map((p) => (
                  <li key={p.channelId}>
                    <button
                      type="button"
                      onClick={() => selectChannel(p.channelId)}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium ${
                        channelId === p.channelId
                          ? "bg-ufe-blue text-white"
                          : "text-zinc-700 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                      }`}
                    >
                      <span className="truncate">@ {p.name}</span>
                      <span className="text-[10px] opacity-70">{p.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Chat window */}
        <div className="flex h-[520px] flex-col rounded-lg border border-black/10 bg-surface dark:border-white/15">
          <div className="border-b border-black/10 px-4 py-3 text-sm font-semibold text-ufe-blue dark:border-white/10 dark:text-white">
            {activeTitle}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <p className="text-xs text-zinc-500">Одоогоор зурвас алга. Эхний зурвасаа бичээрэй!</p>
            ) : (
              messages.map((m) => {
                const mine = user.email === m.senderEmail;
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
          </div>
        </div>
      </div>
    </div>
  );
}
