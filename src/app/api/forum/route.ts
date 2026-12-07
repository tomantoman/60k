// Forum API. Anyone can read; signed-in users can post, comment and vote.
// Authors can delete their own posts/comments; admins can delete anything.
//  GET  ?board=&sort=hot|new|top   -> post list      GET ?id=<postId> -> one post with comments
//  POST { action: "post" | "comment" | "vote", ... }  DELETE { postId, commentId? }
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, textField } from "@/lib/api-input";
import { readDb, writeDb, type ForumComment, type ForumPost, type SessionUser, type Votes } from "@/lib/db";
import { FORUM_BOARDS, hotness, type CommentView, type PostView } from "@/lib/forum";
import { getSessionFromCookie } from "@/lib/session";

const score = (votes: Votes) => Object.values(votes).reduce<number>((sum, v) => sum + v, 0);
const canDelete = (authorId: string, user: SessionUser | null) => !!user && (user.role === "admin" || user.id === authorId);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

function commentView(c: ForumComment, user: SessionUser | null): CommentView {
  return { id: c.id, parentId: c.parentId, authorName: c.authorName, body: c.body, createdAt: c.createdAt,
    score: score(c.votes), myVote: user ? c.votes[user.id] ?? 0 : 0, canDelete: canDelete(c.authorId, user) };
}

function postView(p: ForumPost, user: SessionUser | null, withComments = false): PostView {
  return { id: p.id, board: p.board, title: p.title, body: p.body, authorName: p.authorName, createdAt: p.createdAt,
    score: score(p.votes), myVote: user ? p.votes[user.id] ?? 0 : 0, commentCount: p.comments.length,
    canDelete: canDelete(p.authorId, user), ...(withComments && { comments: p.comments.map((c) => commentView(c, user)) }) };
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const [db, user] = await Promise.all([readDb(), getSessionFromCookie()]);
  const id = params.get("id");
  if (id) {
    const post = db.forum.find((item) => item.id === id);
    return post ? NextResponse.json({ post: postView(post, user, true), signedIn: !!user }) : fail("Пост олдсонгүй.", 404);
  }
  const board = params.get("board");
  const sort = params.get("sort") ?? "hot";
  const posts = db.forum.filter((post) => !board || post.board === board).map((post) => postView(post, user));
  posts.sort(sort === "new" ? (a, b) => b.createdAt.localeCompare(a.createdAt)
    : sort === "top" ? (a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt)
    : (a, b) => hotness(b.score, b.createdAt) - hotness(a.score, a.createdAt));
  return NextResponse.json({ posts, signedIn: !!user });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return fail("Эхлээд нэвтэрнэ үү.", 401);
  const body = await readBody(req);
  const db = await readDb();
  const now = new Date().toISOString();

  if (body.action === "post") {
    const title = textField(body.title, 200);
    const text = textField(body.body, 10000);
    const board = textField(body.board, 30);
    if (!title || !FORUM_BOARDS.some((b) => b.id === board)) return fail("Гарчиг болон самбараа сонгоно уу.", 400);
    const post: ForumPost = { id: randomUUID(), board, title, body: text, authorId: user.id, authorName: user.name,
      votes: { [user.id]: 1 }, comments: [], createdAt: now };
    db.forum.unshift(post);
    await writeDb(db);
    return NextResponse.json({ post: postView(post, user) }, { status: 201 });
  }

  const post = db.forum.find((item) => item.id === body.postId);
  if (!post) return fail("Пост олдсонгүй.", 404);

  if (body.action === "comment") {
    const text = textField(body.body, 5000);
    const parentId = typeof body.parentId === "string" ? body.parentId : undefined;
    if (!text || (parentId && !post.comments.some((c) => c.id === parentId))) return fail("Сэтгэгдлээ бичнэ үү.", 400);
    const comment: ForumComment = { id: randomUUID(), parentId, authorId: user.id, authorName: user.name, body: text,
      votes: { [user.id]: 1 }, createdAt: now };
    post.comments.push(comment);
    await writeDb(db);
    return NextResponse.json({ comment: commentView(comment, user) }, { status: 201 });
  }

  if (body.action === "vote") {
    const value = body.value;
    if (value !== 1 && value !== -1 && value !== 0) return fail("Буруу санал.", 400);
    const target = body.commentId ? post.comments.find((c) => c.id === body.commentId) : post;
    if (!target) return fail("Сэтгэгдэл олдсонгүй.", 404);
    if (value === 0) delete target.votes[user.id]; else target.votes[user.id] = value;
    await writeDb(db);
    return NextResponse.json({ score: score(target.votes), myVote: value });
  }

  return fail("Буруу үйлдэл.", 400);
}

export async function DELETE(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return fail("Эхлээд нэвтэрнэ үү.", 401);
  const body = await readBody(req);
  const db = await readDb();
  const post = db.forum.find((item) => item.id === body.postId);
  if (!post) return fail("Пост олдсонгүй.", 404);
  if (body.commentId) {
    const comment = post.comments.find((c) => c.id === body.commentId);
    if (!comment) return fail("Сэтгэгдэл олдсонгүй.", 404);
    if (!canDelete(comment.authorId, user)) return fail("Устгах эрхгүй.", 403);
    // Keep the thread readable: replies stay, the deleted comment's text is removed.
    comment.body = "[устгагдсан]"; comment.authorName = "[устгагдсан]"; comment.authorId = "";
  } else {
    if (!canDelete(post.authorId, user)) return fail("Устгах эрхгүй.", 403);
    db.forum = db.forum.filter((item) => item !== post);
  }
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
