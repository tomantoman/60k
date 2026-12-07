"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ForumVote } from "@/components/forum-vote";
import { notify } from "@/components/portal-feedback";
import { boardName, timeAgo, type CommentView, type PostView } from "@/lib/forum";
import { Avatar, FlairBadges } from "@/components/avatar";

async function api(method: "POST" | "DELETE", body: object) {
  const res = await fetch("/api/forum", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json()).error ?? "Алдаа гарлаа.");
}

function ReplyBox({ onSubmit, onCancel, placeholder }: { onSubmit: (text: string) => Promise<void>; onCancel?: () => void; placeholder: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault(); if (!text.trim()) return;
      setBusy(true);
      try { await onSubmit(text); setText(""); } finally { setBusy(false); }
    }}>
      <textarea className="portal-control" rows={3} maxLength={5000} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2">
        <button className="portal-primary-button" disabled={busy || !text.trim()}>Илгээх</button>
        {onCancel && <button type="button" className="portal-small-button" onClick={onCancel}>Болих</button>}
      </div>
    </form>
  );
}

export function ForumPostView({ postId }: { postId: string }) {
  const router = useRouter();
  const [post, setPost] = useState<PostView | null>();
  const [signedIn, setSignedIn] = useState(false);
  const [replyTo, setReplyTo] = useState<string>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/forum?id=" + encodeURIComponent(postId)).then(async (res) => {
      const data = await res.json() as { post?: PostView; signedIn?: boolean };
      if (!active) return;
      setPost(data.post ?? null); setSignedIn(!!data.signedIn);
    }).catch(() => { if (active) setError("Пост ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, [postId, revision]);

  async function comment(text: string, parentId?: string) {
    setError("");
    try { await api("POST", { action: "comment", postId, parentId, body: text }); setReplyTo(undefined); setRevision((r) => r + 1); }
    catch (err) { setError(err instanceof Error ? err.message : "Алдаа гарлаа."); }
  }

  async function remove(commentId?: string) {
    if (!window.confirm(commentId ? "Сэтгэгдлийг устгах уу?" : "Постыг устгах уу?")) return;
    try {
      await api("DELETE", { postId, commentId });
      if (commentId) setRevision((r) => r + 1); else { notify("Пост устлаа."); router.push("/forum"); }
    } catch (err) { setError(err instanceof Error ? err.message : "Алдаа гарлаа."); }
  }

  function thread(parentId: string | undefined, depth: number): React.ReactNode {
    const children = (post?.comments ?? []).filter((c) => c.parentId === parentId)
      .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt));
    if (!children.length) return null;
    return (
      <ul className={depth ? "ml-3 space-y-3 border-l-2 border-(--line) pl-3 sm:ml-4 sm:pl-4" : "space-y-4"}>
        {children.map((c: CommentView) => (
          <li key={c.id + revision}>
            <p className="flex items-center gap-1.5 text-xs text-(--muted)"><Avatar name={c.authorName} size="xs" /><strong className="text-(--foreground)">{c.authorName}</strong><FlairBadges name={c.authorName} /> · {timeAgo(c.createdAt)}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <ForumVote horizontal postId={postId} commentId={c.id} score={c.score} myVote={c.myVote} signedIn={signedIn} />
              {signedIn && depth < 4 && <button type="button" className="font-semibold text-(--muted) hover:underline" onClick={() => setReplyTo(c.id)}>Хариулах</button>}
              {c.canDelete && c.authorName !== "[устгагдсан]" && <button type="button" className="font-semibold text-(--muted) hover:underline" onClick={() => remove(c.id)}>Устгах</button>}
            </div>
            {replyTo === c.id && <div className="mt-2"><ReplyBox placeholder={c.authorName + "-д хариулах…"} onSubmit={(t) => comment(t, c.id)} onCancel={() => setReplyTo(undefined)} /></div>}
            <div className="mt-3">{thread(c.id, depth + 1)}</div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="portal-enter space-y-4">
      <p className="text-sm text-(--muted)"><Link href="/forum" className="hover:underline">← Форум</Link></p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {post === undefined && !error && <p role="status">Ачааллаж байна…</p>}
      {post === null && <p className="portal-panel p-5 text-sm">Пост олдсонгүй.</p>}
      {post && <>
        <article className="portal-panel flex gap-3 p-4">
          <ForumVote key={revision} postId={post.id} score={post.score} myVote={post.myVote} signedIn={signedIn} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-(--muted)"><span className="font-semibold text-(--ufe-blue) dark:text-blue-300">{boardName(post.board)}</span> · <Avatar name={post.authorName} size="xs" className="mx-0.5 align-middle" />{post.authorName} <FlairBadges name={post.authorName} /> · {timeAgo(post.createdAt)}</p>
            <h1 className="mt-1 text-xl font-bold leading-snug">{post.title}</h1>
            {post.body && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{post.body}</p>}
            {post.canDelete && <button type="button" className="mt-3 text-xs font-semibold text-(--muted) hover:underline" onClick={() => remove()}>Постыг устгах</button>}
          </div>
        </article>

        <section className="portal-panel space-y-4 p-4">
          <h2 className="font-bold">{post.commentCount} сэтгэгдэл</h2>
          {signedIn
            ? <ReplyBox placeholder="Сэтгэгдэл бичих…" onSubmit={(t) => comment(t)} />
            : <p className="text-sm"><Link href="/login" className="font-semibold text-(--ufe-blue) underline">Нэвтэрч</Link> сэтгэгдэл бичнэ үү.</p>}
          {thread(undefined, 0)}
        </section>
      </>}
    </div>
  );
}
