import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody } from "@/lib/api-input";
import { belongsTo, getBuddyActivity, isStudent, matchView, parseBuddy, profileCard, profileView, removeProfile, saveProfile } from "@/lib/buddy";
import { readDb, writeDb, type BuddyActivity } from "@/lib/db";
import { isDemoDeployment } from "@/lib/demo-mode";
import { getSessionFromCookie } from "@/lib/session";

function matchedIds(activity: BuddyActivity, ownId: string) {
  return new Set(activity.matches.flatMap((m) => m.studentAId === ownId ? [m.studentBId] : m.studentBId === ownId ? [m.studentAId] : []));
}

function error(message: string, status: number) { return NextResponse.json({ error: message }, { status }); }

export async function GET() {
  const user = await getSessionFromCookie();
  if (!user || !isStudent(user)) return error("Оюутны эрхээр нэвтэрнэ үү.", user ? 403 : 401);
  const db = await readDb();
  const own = db.studyProfiles.find((profile) => belongsTo(profile, user));
  const activity = getBuddyActivity(db);
  const seen = new Set(activity.swipes.filter((swipe) => swipe.fromId === own?.id).map((swipe) => swipe.toId));
  const profiles = db.studyProfiles.filter((profile) => !belongsTo(profile, user) && !seen.has(profile.id)).map(profileCard);
  const matches = own ? activity.matches.flatMap((match) => matchView(db, match, own.id) ?? []).reverse() : [];
  // How many already-swiped profiles a deck reset would bring back (everyone except current matches).
  const matched = own ? matchedIds(activity, own.id) : new Set<string>();
  const resettable = [...seen].filter((id) => !matched.has(id) && db.studyProfiles.some((profile) => profile.id === id)).length;
  return NextResponse.json({ own: own ? profileView(own) : null, profiles, matches, resettable,
    account: { name: user.name, email: user.email, year: user.year ?? 1 } });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user || !isStudent(user)) return error("Оюутны эрхээр нэвтэрнэ үү.", user ? 403 : 401);
  const body = await readBody(req);
  const db = await readDb();
  const own = db.studyProfiles.find((profile) => belongsTo(profile, user));
  if (body.action === "saveProfile") {
    const fields = parseBuddy(body);
    if (!fields) return error("Профайлын мэдээллээ шалгана уу. Ур чадвар, хамтрах төрлөөс сонгоно уу.", 400);
    const profile = saveProfile(db, user, fields, own);
    await writeDb(db);
    return NextResponse.json({ own: profileView(profile) }, { status: own ? 200 : 201 });
  }
  const target = db.studyProfiles.find((profile) => profile.id === body.targetId && !belongsTo(profile, user));
  if (!own || !target || (body.action !== "like" && body.action !== "pass")) return error("Профайлаа үүсгээд сонголтоо хийнэ үү.", 400);
  const activity = getBuddyActivity(db);
  if (activity.swipes.some((swipe) => swipe.fromId === own.id && swipe.toId === target.id)) return error("Сонголт бүртгэгдсэн байна.", 409);
  const createdAt = new Date().toISOString();
  activity.swipes.push({ fromId: own.id, toId: target.id, createdAt, choice: body.action });
  let match = null;
  if (body.action === "like") {
    // After a deck reset the earlier like may still exist: don't duplicate it or the match.
    if (!activity.likes.some((like) => like.fromId === own.id && like.toId === target.id)) {
      activity.likes.push({ id: randomUUID(), fromId: own.id, toId: target.id, createdAt });
    }
    // Demo mode: the premade demo profiles like back at once, so the match is created in this
    // same request (reliable even when Vercel spreads requests over several instances).
    if (isDemoDeployment() && target.id.startsWith("demo-buddy-") &&
        !activity.likes.some((like) => like.fromId === target.id && like.toId === own.id)) {
      activity.likes.push({ id: randomUUID(), fromId: target.id, toId: own.id, createdAt });
    }
    if (!matchedIds(activity, own.id).has(target.id) && activity.likes.some((like) => like.fromId === target.id && like.toId === own.id)) {
      match = { id: randomUUID(), studentAId: own.id, studentBId: target.id, createdAt };
      activity.matches.push(match);
    }
  }
  await writeDb(db);
  return NextResponse.json({ match: match ? matchView(db, match, own.id) : null });
}

export async function DELETE(req: Request) {
  const user = await getSessionFromCookie();
  if (!user || !isStudent(user)) return error("Оюутны эрхээр нэвтэрнэ үү.", user ? 403 : 401);
  const body = await readBody(req);
  const db = await readDb();
  const own = db.studyProfiles.find((profile) => belongsTo(profile, user));
  if (!own) return error("Профайл олдсонгүй.", 404);
  if (body.action === "deleteProfile") removeProfile(db, own);
  else if (body.action === "resetDeck") {
    // Bring back every profile you swiped on, except current matches. Likes are kept,
    // so a pending like (yours or theirs) can still become a match.
    const data = getBuddyActivity(db);
    const matched = matchedIds(data, own.id);
    data.swipes = data.swipes.filter((swipe) => swipe.fromId !== own.id || matched.has(swipe.toId));
  }
  else if (body.action === "unmatch") {
    const data = getBuddyActivity(db);
    const match = data.matches.find((item) => item.id === body.matchId && (item.studentAId === own.id || item.studentBId === own.id));
    if (!match) return error("Холболт олдсонгүй.", 404);
    data.matches = data.matches.filter((item) => item.id !== match.id);
    const { studentAId: a, studentBId: b } = match;
    data.likes = data.likes.filter(({ fromId, toId }) => !((fromId === a && toId === b) || (fromId === b && toId === a)));
  } else return error("Буруу үйлдэл.", 400);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
