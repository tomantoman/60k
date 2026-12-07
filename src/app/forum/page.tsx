"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ForumVote } from "@/components/forum-vote";
import { Icon } from "@/components/icon";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader } from "@/components/ui";
import { boardName, FORUM_BOARDS, timeAgo, type ForumSort, type PostView } from "@/lib/forum";
import { Avatar, FlairBadges } from "@/components/avatar";

const SORTS: { id: ForumSort; label: string }[] = [
  { id: "hot", label: "🔥 Эрэлттэй" }, { id: "new", label: "🆕 Шинэ" }, { id: "top", label: "⬆ Шилдэг" },
];

export default function ForumPage() {
  const [board, setBoard] = useState("");
  const [sort, setSort] = useState<ForumSort>("hot");
  const [posts, setPosts] = useState<PostView[]>();
  const [signedIn, setSignedIn] = useState(false);
  const [writing, setWriting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/forum?sort=${sort}${board ? "&board=" + board : ""}`).then((res) => res.json())
      .then((data: { posts: PostView[]; signedIn: boolean }) => { if (active) { setPosts(data.posts); setSignedIn(data.signedIn); } })
      .catch(() => { if (active) setError("Форум ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, [board, sort, revision]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/forum", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "post", board: form.get("board"), title: form.get("title"), body: form.get("body") }) });
      if (!res.ok) throw new Error((await res.json()).error);
      setWriting(false); setSort("new"); setRevision((r) => r + 1); notify("Пост нийтлэгдлээ.");
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Нийтэлж чадсангүй."); }
    finally { setBusy(false); }
  }

  const current = FORUM_BOARDS.find((b) => b.id === board);
  return (
    <div className="portal-enter space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <PageHeader title="Форум" subtitle={current ? current.description : "ISM оюутнуудын асуулт, хариулт, хэлэлцүүлэг"} />
        {signedIn
          ? <button type="button" className="portal-primary-button" onClick={() => { setError(""); setWriting(true); }}>+ Пост бичих</button>
          : <Link href="/login" className="portal-primary-button">Нэвтэрч бичих</Link>}
      </div>

      <nav className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Самбарууд">
        {[{ id: "", name: "Бүгд" }, ...FORUM_BOARDS].map((b) => (
          <button key={b.id} type="button" className="buddy-chip shrink-0" aria-pressed={board === b.id} onClick={() => setBoard(b.id)}>{b.name}</button>
        ))}
      </nav>

      <div className="flex gap-1.5" role="group" aria-label="Эрэмбэлэх">
        {SORTS.map((s) => (
          <button key={s.id} type="button" className="portal-small-button" aria-pressed={sort === s.id}
            style={sort === s.id ? { borderColor: "var(--ufe-blue)", color: "var(--ufe-blue)", fontWeight: 700 } : undefined}
            onClick={() => setSort(s.id)}>{s.label}</button>
        ))}
      </div>

      {error && !writing && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {posts === undefined && !error && <p role="status">Ачааллаж байна…</p>}
      {posts && !posts.length && <p className="portal-panel p-5 text-sm text-(--muted)">Энэ самбарт пост алга. Эхнийх нь болоорой!</p>}

      <div className="space-y-2.5">
        {posts?.map((post) => (
          <article key={post.id + revision} className="portal-panel flex gap-3 p-3 sm:p-4">
            <ForumVote postId={post.id} score={post.score} myVote={post.myVote} signedIn={signedIn} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-(--muted)">
                <button type="button" className="font-semibold text-(--ufe-blue) hover:underline dark:text-blue-300" onClick={() => setBoard(post.board)}>
                  {boardName(post.board)}
                </button>
                {" · "}<Avatar name={post.authorName} size="xs" className="mx-0.5 align-middle" />{post.authorName} <FlairBadges name={post.authorName} /> · {timeAgo(post.createdAt)}
              </p>
              <Link href={`/forum/${post.id}`} className="mt-1 block font-bold leading-snug hover:underline">{post.title}</Link>
              {post.body && <p className="mt-1 line-clamp-2 text-sm text-(--muted)">{post.body}</p>}
              <Link href={`/forum/${post.id}`} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-(--muted) hover:underline">
                <Icon name="chat" className="size-4" />{post.commentCount} сэтгэгдэл
              </Link>
            </div>
          </article>
        ))}
      </div>

      <PortalDialog open={writing} title="Пост бичих" onClose={() => { if (!busy) setWriting(false); }}>
        <form className="space-y-3" onSubmit={create}>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <label className="portal-field">Самбар
            <select name="board" className="portal-control" defaultValue={board || "general"}>
              {FORUM_BOARDS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="portal-field">Гарчиг <input name="title" required maxLength={200} /></label>
          <label className="portal-field">Агуулга (заавал биш) <textarea name="body" rows={6} maxLength={10000} className="portal-control" /></label>
          <div className="flex gap-2">
            <button type="button" className="portal-small-button" disabled={busy} onClick={() => setWriting(false)}>Буцах</button>
            <button className="portal-primary-button" disabled={busy}>Нийтлэх</button>
          </div>
        </form>
      </PortalDialog>
    </div>
  );
}
