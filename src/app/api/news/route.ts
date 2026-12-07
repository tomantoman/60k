// Department news: anyone can read; teachers and admins can post; the author or an admin can delete.
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, textField } from "@/lib/api-input";
import { readDb, writeDb, type NewsPost, type SessionUser } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";

import { NEWS_CATEGORIES } from "@/lib/news";

function canPost(user: SessionUser | null) {
  return user?.role === "professor" || user?.role === "admin";
}

function view(post: NewsPost, user: SessionUser | null) {
  const { authorEmail, ...rest } = post;
  return { ...rest, canDelete: user?.role === "admin" || (canPost(user) && user?.email === authorEmail) };
}

export async function GET() {
  const [db, user] = await Promise.all([readDb(), getSessionFromCookie()]);
  const news = [...db.news].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ news: news.map((post) => view(post, user)), canPost: canPost(user) });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!canPost(user)) return NextResponse.json({ error: "Зөвхөн багш, админ мэдээ нэмнэ." }, { status: user ? 403 : 401 });
  const body = await readBody(req);
  const title = textField(body.title, 200);
  const text = textField(body.body, 5000);
  const category = textField(body.category, 40);
  if (!title || !text || !NEWS_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Гарчиг, агуулга, ангиллаа бөглөнө үү." }, { status: 400 });
  }
  const db = await readDb();
  const post: NewsPost = { id: randomUUID(), title, body: text, category, authorName: user!.name,
    authorEmail: user!.email, createdAt: new Date().toISOString() };
  db.news.unshift(post);
  await writeDb(db);
  return NextResponse.json({ post: view(post, user) }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getSessionFromCookie();
  if (!canPost(user)) return NextResponse.json({ error: "Хандах эрхгүй." }, { status: user ? 403 : 401 });
  const { id } = await readBody(req);
  const db = await readDb();
  const post = db.news.find((item) => item.id === id);
  if (!post) return NextResponse.json({ error: "Мэдээ олдсонгүй." }, { status: 404 });
  if (!view(post, user).canDelete) return NextResponse.json({ error: "Энэ мэдээг устгах эрхгүй." }, { status: 403 });
  db.news = db.news.filter((item) => item !== post);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
