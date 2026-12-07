import { NextResponse } from "next/server";
import { readBody } from "@/lib/api-input";
import { belongsTo, isStudent, parseBuddy, profileView, removeProfile, saveProfile } from "@/lib/buddy";
import { readDb, stripPassword, writeDb } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";

async function authorize() {
  const user = await getSessionFromCookie();
  return user?.role === "admin" ? null : NextResponse.json({ error: "Админ эрх шаардлагатай." }, { status: user ? 403 : 401 });
}

export async function GET() {
  const denied = await authorize(); if (denied) return denied;
  const db = await readDb();
  const accounts = db.users.filter(isStudent).map(({ id, name, email, year }) => ({
    id, name, email, year, existing: db.studyProfiles.some((profile) => belongsTo(profile, { id, email })),
  }));
  return NextResponse.json({ profiles: db.studyProfiles.map(profileView), accounts });
}

export async function POST(req: Request) {
  const denied = await authorize(); if (denied) return denied;
  const body = await readBody(req);
  const db = await readDb();
  const previous = db.studyProfiles.find((profile) => profile.id === body.id);
  if (body.id !== undefined && !previous) return NextResponse.json({ error: "Профайл олдсонгүй." }, { status: 404 });
  const fields = parseBuddy(body);
  if (!fields) return NextResponse.json({ error: "Профайлын мэдээллээ шалгана уу." }, { status: 400 });
  if (previous) Object.assign(previous, fields);
  else {
    const account = db.users.find((user) => user.id === body.userId && isStudent(user));
    if (!account || db.studyProfiles.some((profile) => belongsTo(profile, account))) {
      return NextResponse.json({ error: "Профайлгүй оюутны бүртгэл сонгоно уу." }, { status: 409 });
    }
    saveProfile(db, stripPassword(account), fields);
  }
  await writeDb(db);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const denied = await authorize(); if (denied) return denied;
  const body = await readBody(req);
  const db = await readDb();
  const profile = db.studyProfiles.find((item) => item.id === body.id);
  if (!profile) return NextResponse.json({ error: "Профайл олдсонгүй." }, { status: 404 });
  removeProfile(db, profile);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
