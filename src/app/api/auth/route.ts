import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_USERS, type SessionUser, type UserRole } from "@/lib/db";

const COOKIE_NAME = "ufe_ism_user";

export async function GET() {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return NextResponse.json({ user: null });
  try {
    return NextResponse.json({ user: JSON.parse(raw) as SessionUser });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    demoEmail?: string;
    name?: string;
    email?: string;
    role?: UserRole;
  };

  let user: SessionUser | undefined;
  if (body.demoEmail) {
    user = DEMO_USERS.find((u) => u.email === body.demoEmail);
  }

  if (!user) {
    const email = (body.email ?? "").trim().toLowerCase();
    const name = (body.name ?? "").trim() || email.split("@")[0] || "Оюутан";
    if (!email) {
      return NextResponse.json({ error: "Имэйл хаяг оруулна уу." }, { status: 400 });
    }
    const matchedDemo = DEMO_USERS.find((u) => u.email === email);
    user = matchedDemo ?? {
      id: `u-${Date.now()}`,
      name,
      email,
      role: body.role === "skilled" ? "skilled" : "student",
    };
  }

  const res = NextResponse.json({ user });
  res.cookies.set(COOKIE_NAME, JSON.stringify(user), {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
