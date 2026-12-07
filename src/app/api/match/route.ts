import { getSessionFromCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ profiles: [] }, { status: 401 });
  const db = await readDb();
  const myMatches = db.matches[user.email] ?? [];
  const profiles = db.studyProfiles.map((p) => ({
    ...p,
    matchedByMe: myMatches.includes(p.id),
  }));
  return NextResponse.json({ profiles });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
  const body = (await req.json()) as {
    action?: "match" | "registerProfile";
    targetId?: string;
    profile?: {
      courses: string[];
      studyStyle: string;
      goal: string;
    };
  };

  const db = await readDb();

  if (body.action === "registerProfile" && body.profile) {
    if (!Array.isArray(body.profile.courses) || !body.profile.courses.every((course) => typeof course === "string") ||
        typeof body.profile.studyStyle !== "string" || typeof body.profile.goal !== "string") {
      return NextResponse.json({ error: "Буруу мэдээлэл." }, { status: 400 });
    }
    const email = user.email;
    const existingIdx = db.studyProfiles.findIndex((p) => p.email === email);
    const nextProfile = {
      id: existingIdx >= 0 ? db.studyProfiles[existingIdx].id : `sp-${Date.now()}`,
      name: user.name,
      email,
      age: user.age ?? 19,
      year: user.year ?? 2,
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

  const targetId = body.targetId;
  if (body.action === "match" && targetId && db.studyProfiles.some((profile) => profile.id === targetId)) {
    const email = user.email;
    const current = db.matches[email] ?? [];
    const exists = current.includes(targetId);
    db.matches[email] = exists
      ? current.filter((id) => id !== targetId)
      : [...current, targetId];
    await writeDb(db);
    return NextResponse.json({ matched: !exists });
  }

  return NextResponse.json({ error: "Буруу хүсэлт." }, { status: 400 });
}
