"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/ui";
import type { SessionUser } from "@/lib/db";

type Person = { id: string; name: string };
type ChatMessage = { id: string; senderName: string; text: string; createdAt: string; mine: boolean };
type Channel = { id: string; name: string; count?: number };
type Chat = { groups: Channel[]; dmPeers: Channel[]; messages: ChatMessage[] };
const EMPTY: Chat = { groups: [], dmPeers: [], messages: [] };

function directChannel(user: SessionUser, person: Person) {
  return { id: "direct:" + [user.id, person.id].sort().join(":"), name: person.name };
}

export default function ChatPage() {
  const [user, setUser] = useState<SessionUser | null>();
  const [directory, setDirectory] = useState<Person[]>([]);
  const [data, setData] = useState<Chat>(EMPTY);
  const [channel, setChannel] = useState<Channel>();
  const [leaving, setLeaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [invites, setInvites] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/auth?suggest=1").then(async (res) => {
      if (!res.ok) throw new Error();
      const auth = await res.json() as { user: SessionUser | null; directory?: Person[] };
      if (!active) return;
      const people = (auth.directory ?? []).filter((person) => person.id !== auth.user?.id);
      setUser(auth.user); setDirectory(people);
      const peerId = new URLSearchParams(window.location.search).get("peer");
      const peer = people.find((person) => person.id === peerId);
      if (peer && auth.user) setChannel(directChannel(auth.user, peer));
    }).catch(() => { if (active) setError("Чат ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      try {
        const res = await fetch(channel ? "/api/chat?channelId=" + encodeURIComponent(channel.id) : "/api/chat");
        if (!active) return;
        if (res.status === 403 && channel) {
          setChannel(undefined); setError("Энэ чатад хандах эрхгүй.");
          return;
        }
        if (!res.ok) throw new Error();
        const next = await res.json() as Chat;
        if (active) setData(next);
      } catch { if (active) setError("Чат ачаалахад алдаа гарлаа."); }
    }
    load();
    const timer = setInterval(load, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [user, channel, revision]);

  function select(next?: Channel) {
    setData((current) => ({ ...current, messages: [] }));
    setChannel(next); setMessage(""); setError("");
  }

  async function action(body: object) {
    const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await res.json() as { group?: Channel; error?: string };
    if (!res.ok) throw new Error(result.error ?? "Өөрчлөлт хадгалагдсангүй.");
    return result;
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await action({ action: "createGroup", name: form.get("name"), memberIds: invites });
      notify("Бүлэг үүслээ.");
      select(result.group); setCreating(false); setInvites([]);
      refresh((value) => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Бүлэг үүсгэж чадсангүй."); }
    finally { setBusy(false); }
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!channel || !message.trim()) return;
    setBusy(true); setError("");
    try {
      await action({ action: "send", channelId: channel.id, text: message });
      setMessage(""); refresh((value) => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Зурвас илгээгдсэнгүй."); }
    finally { setBusy(false); }
  }

  async function leave() {
    if (!channel) return;
    setBusy(true); setError("");
    try {
      await action({ action: "leaveGroup", channelId: channel.id });
      setLeaving(false); notify("Бүлгээс гарлаа.");
      select(); refresh((value) => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Бүлгээс гарч чадсангүй."); }
    finally { setBusy(false); }
  }

  const matches = directory.filter((person) => person.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <PageHeader title="Чат & бүлэг" />
      {error && <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {user === null && <Link href="/login" className="portal-text-link">Нэвтрэх <Icon name="arrow" /></Link>}
      {user === undefined && !error && <p role="status">Ачааллаж байна…</p>}
      {user && (
        <div className="grid gap-4 lg:grid-cols-[minmax(14rem,.75fr)_minmax(0,1.75fr)]">
          <aside className="portal-panel space-y-4 p-4">
            <button type="button" className="portal-small-button" onClick={() => { setCreating(!creating); setSearch(""); }}>
              {creating ? "Хаах" : "+ Бүлэг үүсгэх"}
            </button>
            {creating ? (
              <form className="space-y-3" onSubmit={create}>
                <label className="portal-field">Бүлгийн нэр <input name="name" required maxLength={60} /></label>
                <label className="portal-field">Гишүүн хайх <input value={search} onChange={(event) => setSearch(event.target.value)} /></label>
                <fieldset className="max-h-52 space-y-2 overflow-auto">
                  <legend className="mb-1 text-xs text-(--muted)">Сонгосон гишүүд: {invites.length}</legend>
                  {matches.slice(0, 25).map((person) => (
                    <label className="flex items-center gap-2 text-sm" key={person.id}>
                      <input type="checkbox" checked={invites.includes(person.id)} disabled={busy}
                        onChange={(event) => setInvites((previous) => event.target.checked ? [...previous, person.id] : previous.filter((id) => id !== person.id))} />
                      {person.name}
                    </label>
                  ))}
                </fieldset>
                <button className="portal-small-button" disabled={busy || !invites.length}>Үүсгэх</button>
              </form>
            ) : (
              <label className="portal-field">Хувийн чат эхлүүлэх
                <select className="portal-control" value="" onChange={(event) => {
                  const peer = directory.find((person) => person.id === event.target.value);
                  if (peer) select(directChannel(user, peer));
                }} disabled={busy}>
                  <option value="">Хүн сонгох</option>
                  {directory.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
              </label>
            )}
            <div className="space-y-1 border-t border-(--line) pt-3">
              {[...data.groups, ...data.dmPeers].map((item) => (
                <button key={item.id} type="button" disabled={busy} aria-pressed={channel?.id === item.id}
                  className="portal-channel" onClick={() => select(item)}>
                  <Icon name={item.count ? "people" : "chat"} /><span>{item.name}</span>{item.count && <small>{item.count}</small>}
                </button>
              ))}
            </div>
          </aside>
          <section className="portal-panel min-w-0 p-4">
            {channel ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-(--line) pb-3">
                  <h2 className="min-w-0 break-words text-lg font-bold">{channel.name}</h2>
                  {channel.id.startsWith("group:") && <button type="button" className="portal-small-button shrink-0" disabled={busy} onClick={() => setLeaving(true)}>Бүлгээс гарах</button>}
                </div>
                <ul className="h-[22rem] space-y-3 overflow-auto py-3" aria-label="Зурвасууд">
                  {!data.messages.length && <li className="text-sm text-(--muted)">Одоогоор зурвас алга.</li>}
                  {data.messages.map((item) => (
                    <li key={item.id} data-own={item.mine} className="portal-message">
                      <strong className="text-xs">{item.senderName}</strong><p className="whitespace-pre-wrap text-sm">{item.text}</p>
                    </li>
                  ))}
                </ul>
                <form onSubmit={send} className="flex gap-2">
                  <input className="portal-control flex-1" aria-label="Зурвас" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} required />
                  <button className="portal-small-button" disabled={busy || !message.trim()}>Илгээх</button>
                </form>
              </>
            ) : <p className="text-sm text-(--muted)">Бүлгээ сонгох эсвэл шинэ чат эхлүүлээрэй.</p>}
          </section>
        </div>
      )}
      <PortalDialog open={leaving} title="Бүлгээс гарах уу?" onClose={() => { if (!busy) setLeaving(false); }}>
        <p className="mb-4 text-sm text-(--muted)">Гарсны дараа бүлгийн зурвасууд харагдахгүй.</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2"><button className="portal-small-button" disabled={busy} onClick={() => setLeaving(false)}>Буцах</button>
          <button className="portal-danger-button" disabled={busy} onClick={leave}>Гарах</button></div>
      </PortalDialog>
    </>
  );
}
