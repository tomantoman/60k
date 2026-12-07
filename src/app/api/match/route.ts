import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const email = (url.searchParams.get("email") ?? "").toLowerCase();
  const db = await readDb();
  const myMatches = email ? db.matches[email] ?? [] : [];
  const profiles = db.studyProfiles.map((p) => ({
    ...p,
    matchedByMe: myMatches.includes(p.id),
  }));
  return NextResponse.json({ profiles });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: "match" | "registerProfile";
    userEmail?: string;
    targetId?: string;
    profile?: {
      name: string;
      email: string;
      age: number;
      year: number;
      courses: string[];
      studyStyle: string;
      goal: string;
    };
  };

  const db = await readDb();

  if (body.action === "registerProfile" && body.profile) {
    const email = body.profile.email.trim().toLowerCase();
    const existingIdx = db.studyProfiles.findIndex((p) => p.email === email);
    const nextProfile = {
      id: existingIdx >= 0 ? db.studyProfiles[existingIdx].id : `sp-${Date.now()}`,
      name: body.profile.name.trim(),
      email,
      age: Number(body.profile.age) || 19,
      year: Number(body.profile.year) || 2,
      program: "ISM",
      courses: body.profile.courses,
      studyStyle: body.profile.studyStyle.trim(),
      goal: body.profile.goal.trim(),
    };
    if (existingIdx >= 0) db.studyProfiles[existingIdx] = nextProfile;
    else db.studyProfiles.unshift(nextProfile);
    await writeDb(db);
    return NextResponse.json({ profile: nextProfile }, { status: 201 });
  }

  if (body.userEmail && body.targetId) {
    const email = body.userEmail.toLowerCase();
    const current = db.matches[email] ?? [];
    const exists = current.includes(body.targetId);
    db.matches[email] = exists
      ? current.filter((id) => id !== body.targetId)
      : [...current, body.targetId];
    await writeDb(db);
    return NextResponse.json({ matched: !exists });
  }

  return NextResponse.json({ error: "Буруу хүсэлт." }, { status: 400 });
}
