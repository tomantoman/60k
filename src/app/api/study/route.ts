// Study-hours leaderboard. Anyone can view; students and Buddies log their own study time
// (honour system, capped per entry and per day). Users can delete their own entries.
//  GET ?period=week|month|all   POST { minutes, date?, courseCode?, note? }   DELETE { id }
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, textField } from "@/lib/api-input";
import { readDb, writeDb } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";
import { MAX_MINUTES_PER_DAY, MAX_MINUTES_PER_LOG, rankStudy, type StudyPeriod } from "@/lib/study";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const canLog = (role?: string) => role === "student" || role === "buddy";

export async function GET(req: Request) {
  const param = new URL(req.url).searchParams.get("period");
  const period: StudyPeriod = param === "month" || param === "all" ? param : "week";
  const [db, user] = await Promise.all([readDb(), getSessionFromCookie()]);
  const mine = user ? db.studyLogs.filter((log) => log.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
    .map(({ id, minutes, courseCode, note, date }) => ({ id, minutes, courseCode, note, date })) : [];
  const today = new Date().toISOString().slice(0, 10);
  const minDate = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  return NextResponse.json({ rows: rankStudy(db.studyLogs, period, user?.id), mine, canLog: canLog(user?.role), today, minDate });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return fail("Эхлээд нэвтэрнэ үү.", 401);
  if (!canLog(user.role)) return fail("Зөвхөн оюутан, Buddy цаг бүртгэнэ.", 403);
  const body = await readBody(req);
  const minutes = body.minutes;
  const today = new Date().toISOString().slice(0, 10);
  const date = typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : today;
  if (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 5 || minutes > MAX_MINUTES_PER_LOG) {
    return fail("Хугацаа 5 минутаас 12 цагийн хооронд байна.", 400);
  }
  if (date > today || date < new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10)) {
    return fail("Сүүлийн 7 хоногийн цагийг л бүртгэнэ.", 400);
  }
  const db = await readDb();
  const sameDay = db.studyLogs.filter((log) => log.userId === user.id && log.date === date).reduce((sum, log) => sum + log.minutes, 0);
  if (sameDay + minutes > MAX_MINUTES_PER_DAY) return fail("Нэг өдөрт 16 цагаас илүү бүртгэх боломжгүй.", 400);
  db.studyLogs.push({ id: randomUUID(), userId: user.id, userName: user.name, minutes, date,
    courseCode: textField(body.courseCode, 24) || undefined, note: textField(body.note, 200) || undefined,
    createdAt: new Date().toISOString() });
  await writeDb(db);
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return fail("Эхлээд нэвтэрнэ үү.", 401);
  const { id } = await readBody(req);
  const db = await readDb();
  const log = db.studyLogs.find((item) => item.id === id);
  if (!log) return fail("Бүртгэл олдсонгүй.", 404);
  if (log.userId !== user.id && user.role !== "admin") return fail("Устгах эрхгүй.", 403);
  db.studyLogs = db.studyLogs.filter((item) => item !== log);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
