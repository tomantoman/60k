import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { isSeedAccount, readDb, stripPassword, writeDb } from "@/lib/db";
import { isDemoDeployment, isDemoLoginEnabled } from "@/lib/demo-mode";
import { hashPassword, isPasswordHash, verifyPassword } from "@/lib/password";
import { endSession, getSessionFromCookie, startPublicDemoSession, startSession } from "@/lib/session";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const suggest = url.searchParams.get("suggest");
  const user = await getSessionFromCookie();

  if (suggest === "1" && user) {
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
  const body = (await req.json().catch(() => null)) as {
    action?: "login" | "register" | "demo" | "applyBuddy";
    email?: string;
    password?: string;
    name?: string;
    age?: number;
    year?: number;
    buddyCourses?: string[];
    buddyBio?: string;
  } | null;
  if (!body || typeof body !== "object" ||
      (body.email !== undefined && typeof body.email !== "string") ||
      (body.name !== undefined && typeof body.name !== "string") ||
      (body.password !== undefined && typeof body.password !== "string")) {
    return NextResponse.json({ error: "Буруу мэдээлэл." }, { status: 400 });
  }

  const db = await readDb();

  if (body.action === "applyBuddy") {
    const session = await getSessionFromCookie();
    if (!session) {
      return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
    }
    if (session.role !== "student" || session.buddyStatus === "pending") {
      return NextResponse.json({ error: "Buddy хүсэлт илгээх боломжгүй." }, { status: 409 });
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
    return NextResponse.json({ user: updated });
  }

  if (body.action === "register") {
    const email = (body.email ?? "").trim().toLowerCase();
    const password = (body.password ?? "").trim();
    const name = (body.name ?? "").trim();
    if (!email || !password || !name) {
      return NextResponse.json({ error: "Нэр, имэйл болон нууц үгээ бүрэн оруулна уу." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Имэйл хаяг болон 8–128 тэмдэгттэй нууц үг оруулна уу." }, { status: 400 });
    }
    const passwordHash = await hashPassword(password);
    if (db.users.some((u) => u.email === email)) {
      return NextResponse.json({ error: "Энэ имэйл бүртгэлтэй байна. Нууц үгээрээ нэвтэрнэ үү." }, { status: 409 });
    }
    const newUser = {
      id: randomUUID(),
      name,
      email,
      password: passwordHash,
      role: "student" as const,
      age: body.age ?? 19,
      year: body.year ?? 2,
      program: "Мэдээллийн системийн менежмент",
      buddyStatus: "none" as const,
    };
    db.users.push(newUser);
    await writeDb(db);
    const safe = stripPassword(newUser);
    return startSession(NextResponse.json({ user: safe }, { status: 201 }), safe.id);
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const found = db.users.find((u) => u.email === email);

  if (body.action === "demo") {
    if (!isDemoLoginEnabled() || !found || !isSeedAccount(found.id)) {
      return NextResponse.json({ error: "Туршилтын эрх олдсонгүй." }, { status: 404 });
    }
    const safe = stripPassword(found);
    const response = NextResponse.json({ user: safe });
    return isDemoDeployment()
      ? startPublicDemoSession(response, safe.id)
      : startSession(response, safe.id);
  }

  const password = (body.password ?? "").trim();
  if (!email || !password) {
    return NextResponse.json({ error: "Имэйл болон нууц үгээ оруулна уу." }, { status: 400 });
  }
  const productionSeed = found && process.env.NODE_ENV !== "development" && isSeedAccount(found.id);
  const adminPassword = process.env.UNIHUB_ADMIN_PASSWORD;
  const validPassword = found && password.length <= 128 && (productionSeed
    ? found.id === "u-admin" && !!adminPassword && adminPassword.length >= 16 && password === adminPassword
    : await verifyPassword(password, found.password));
  if (!found || !validPassword) {
    return NextResponse.json({ error: "Имэйл эсвэл нууц үг буруу байна." }, { status: 401 });
  }

  if (!productionSeed && !isPasswordHash(found.password)) {
    const previous = found.password;
    const hash = await hashPassword(password);
    if (found.password === previous) {
      found.password = hash;
      await writeDb(db);
    }
  }
  const safe = stripPassword(found);
  return startSession(NextResponse.json({ user: safe }), safe.id);
}

export async function DELETE() {
  return endSession(NextResponse.json({ ok: true }));
}
