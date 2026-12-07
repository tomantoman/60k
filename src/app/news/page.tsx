"use client";

import { useEffect, useState } from "react";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader } from "@/components/ui";
import { NEWS_CATEGORIES } from "@/lib/news";

type News = { id: string; title: string; body: string; category: string; authorName: string; createdAt: string; canDelete: boolean };
const PAGE_SIZE = 5;

function formatDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function NewsPage() {
  const [news, setNews] = useState<News[]>();
  const [canPost, setCanPost] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<News>();
  // Filters: draft values are applied when "Хайх" is pressed, like the university site.
  const [draft, setDraft] = useState({ title: "", from: "", to: "" });
  const [filter, setFilter] = useState(draft);
  const [page, setPage] = useState(1);

  async function load() {
    const res = await fetch("/api/news");
    if (!res.ok) throw new Error();
    const data = (await res.json()) as { news: News[]; canPost: boolean };
    setNews(data.news); setCanPost(data.canPost);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/news").then((res) => res.json()).then((data: { news: News[]; canPost: boolean }) => {
      if (active) { setNews(data.news); setCanPost(data.canPost); }
    }).catch(() => { if (active) setError("Мэдээ ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, []);

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.get("title"), body: form.get("body"), category: form.get("category") }) });
      if (!res.ok) throw new Error((await res.json()).error);
      await load(); setAdding(false); setPage(1); notify("Мэдээ нийтлэгдлээ.");
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Мэдээ нийтэлж чадсангүй."); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/news", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: deleting.id }) });
      if (!res.ok) throw new Error((await res.json()).error);
      await load(); setDeleting(undefined); notify("Мэдээ устлаа.");
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Устгаж чадсангүй."); }
    finally { setBusy(false); }
  }

  const q = filter.title.trim().toLowerCase();
  const filtered = (news ?? []).filter((post) => {
    const day = post.createdAt.slice(0, 10);
    return (!q || post.title.toLowerCase().includes(q)) && (!filter.from || day >= filter.from) && (!filter.to || day <= filter.to);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="portal-enter space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <PageHeader title="Мэдээлэл" subtitle="Мэдээллийн системийн менежментийн тэнхимийн мэдээ, зарлал" />
        {canPost && <button type="button" className="portal-primary-button" onClick={() => { setError(""); setAdding(true); }}>+ Мэдээ нэмэх</button>}
      </div>

      <form className="portal-panel flex flex-wrap items-end gap-3 p-4"
        onSubmit={(event) => { event.preventDefault(); setFilter(draft); setPage(1); }}>
        <label className="portal-field min-w-48 flex-1">Гарчиг
          <input value={draft.title} placeholder="Гарчиг" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </label>
        <label className="portal-field">Эхлэх
          <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        </label>
        <label className="portal-field">Дуусах
          <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        </label>
        <button className="portal-primary-button">Хайх</button>
        {(filter.title || filter.from || filter.to) && (
          <button type="button" className="portal-small-button" onClick={() => { const empty = { title: "", from: "", to: "" }; setDraft(empty); setFilter(empty); setPage(1); }}>Цэвэрлэх</button>
        )}
      </form>

      {error && !adding && !deleting && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {news === undefined && !error && <p role="status">Ачааллаж байна…</p>}

      {pages > 1 && (
        <nav className="flex flex-wrap gap-1.5" aria-label="Хуудаслалт">
          <button type="button" className="portal-small-button" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Өмнөх">‹</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className="portal-small-button" aria-current={n === current ? "page" : undefined}
              style={n === current ? { borderColor: "var(--ufe-blue)", color: "var(--ufe-blue)", fontWeight: 700 } : undefined}
              onClick={() => setPage(n)}>{n}</button>
          ))}
          <button type="button" className="portal-small-button" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Дараах">›</button>
        </nav>
      )}

      {news && !filtered.length && <p className="portal-panel p-5 text-sm text-(--muted)">Тохирох мэдээ олдсонгүй.</p>}

      {shown.map((post) => (
        <article key={post.id} className="portal-panel overflow-hidden">
          <h2 className="border-b border-(--ufe-blue) px-5 py-4 text-base font-bold text-(--ufe-blue) dark:text-blue-300">{post.title}</h2>
          <div className="space-y-3 px-5 py-4">
            <p className="whitespace-pre-line text-sm leading-relaxed">{post.body}</p>
            <div className="flex flex-wrap items-end justify-between gap-2">
              {post.canDelete
                ? <button type="button" className="portal-small-button" onClick={() => { setError(""); setDeleting(post); }}>Устгах</button>
                : <span />}
              <p className="text-right text-xs text-(--ufe-blue) dark:text-blue-300">
                {post.authorName}<br />[{post.category}] {formatDate(post.createdAt)}
              </p>
            </div>
          </div>
        </article>
      ))}

      <PortalDialog open={adding} title="Мэдээ нэмэх" onClose={() => { if (!busy) setAdding(false); }}>
        <form className="space-y-3" onSubmit={add}>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <label className="portal-field">Гарчиг <input name="title" required maxLength={200} /></label>
          <label className="portal-field">Ангилал
            <select name="category" className="portal-control" defaultValue={NEWS_CATEGORIES[0]}>
              {NEWS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="portal-field">Агуулга <textarea name="body" required maxLength={5000} rows={6} className="portal-control" /></label>
          <div className="flex gap-2">
            <button type="button" className="portal-small-button" disabled={busy} onClick={() => setAdding(false)}>Буцах</button>
            <button className="portal-primary-button" disabled={busy}>Нийтлэх</button>
          </div>
        </form>
      </PortalDialog>

      <PortalDialog open={!!deleting} title="Мэдээ устгах уу?" onClose={() => { if (!busy) setDeleting(undefined); }}>
        <p className="mb-4 text-sm">{deleting?.title}</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="portal-small-button" disabled={busy} onClick={() => setDeleting(undefined)}>Буцах</button>
          <button type="button" className="portal-danger-button" disabled={busy} onClick={remove}>Устгах</button>
        </div>
      </PortalDialog>
    </div>
  );
}
