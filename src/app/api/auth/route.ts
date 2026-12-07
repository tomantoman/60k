import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readDb, stripPassword, writeDb, type SessionUser } from "@/lib/db";

const COOKIE_NAME = "ufe_ism_user";

export async function getSessionFromCookie(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SessionUser;
    const db = await readDb();
    const fresh = db.users.find((u) => u.email === parsed.email);
    return fresh ? stripPassword(fresh) : parsed;
  } catch {
    return null;
  }
}

function withCookie(res: NextResponse, user: SessionUser) {
  res.cookies.set(COOKIE_NAME, JSON.stringify(user), {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const suggest = url.searchParams.get("suggest");
  const user = await getSessionFromCookie();

  if (suggest === "1") {
    const db = await readDb();
    const directory = db.users.map((u) => ({
      name: u.name,
      email: u.email,
      role: u.role,
    }));
    return NextResponse.json({ user, directory });
  }

  return NextResponse.json({ user });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: "login" | "register" | "demo" | "applyBuddy";
    email?: string;
    password?: string;
    name?: string;
    age?: number;
    year?: number;
    buddyCourses?: string[];
    buddyBio?: string;
  };

  const db = await readDb();

  if (body.action === "applyBuddy") {
    const session = await getSessionFromCookie();
    if (!session) {
      return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
    }
    const idx = db.users.findIndex((u) => u.email === session.email);
    if (idx === -1) {
      return NextResponse.json({ error: "Хэрэглэгч олдсонгүй." }, { status: 404 });
    }
    db.users[idx] = {
      ...db.users[idx],
      buddyStatus: "pending",
      buddyCourses: body.buddyCourses ?? [],
      buddyBio: body.buddyBio ?? "",
    };
    await writeDb(db);
    const updated = stripPassword(db.users[idx]);
    return withCookie(NextResponse.json({ user: updated }), updated);
  }

  if (body.action === "register") {
    const email = (body.email ?? "").trim().toLowerCase();
    const password = (body.password ?? "").trim();
    const name = (body.name ?? "").trim();
    if (!email || !password || !name) {
      return NextResponse.json({ error: "Нэр, имэйл болон нууц үгээ бүрэн оруулна уу." }, { status: 400 });
    }
    if (db.users.some((u) => u.email === email)) {
      return NextResponse.json({ error: "Энэ имэйл бүртгэлтэй байна. Нууц үгээрээ нэвтэрнэ үү." }, { status: 409 });
    }
    const newUser = {
      id: `u-${Date.now()}`,
      name,
      email,
      password,
      role: "student" as const,
      age: body.age ?? 19,
      year: body.year ?? 2,
      program: "Мэдээллийн системийн менежмент",
      buddyStatus: "none" as const,
    };
    db.users.push(newUser);
    await writeDb(db);
    const safe = stripPassword(newUser);
    return withCookie(NextResponse.json({ user: safe }, { status: 201 }), safe);
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const found = db.users.find((u) => u.email === email);

  if (body.action === "demo") {
    if (!found) {
      return NextResponse.json({ error: "Туршилтын эрх олдсонгүй." }, { status: 404 });
    }
    const safe = stripPassword(found);
    return withCookie(NextResponse.json({ user: safe }), safe);
  }

  const password = (body.password ?? "").trim();
  if (!email || !password) {
    return NextResponse.json({ error: "Имэйл болон нууц үгээ оруулна уу." }, { status: 400 });
  }
  if (!found || found.password !== password) {
    return NextResponse.json({ error: "Имэйл эсвэл нууц үг буруу байна." }, { status: 401 });
  }

  const safe = stripPassword(found);
  return withCookie(NextResponse.json({ user: safe }), safe);
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
