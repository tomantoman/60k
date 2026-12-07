import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, stringList, textField } from "@/lib/api-input";
import { readDb, writeDb } from "@/lib/db";
import { professors } from "@/lib/mock-data";
import { getSessionFromCookie } from "@/lib/session";
import type { Course, Software, Support } from "@/lib/types";

function isSupport(value: unknown): value is Support {
  return value === "native" || value === "partial" || value === "none";
}

function softwareList(value: unknown): Software[] | null {
  if (!Array.isArray(value) || value.length > 40) return null;
  const items: Software[] = [];
  for (const item of value as Record<string, unknown>[]) {
    if (!item || typeof item !== "object") return null;
    const name = textField(item.name, 100);
    if (!name || !isSupport(item.windows) || !isSupport(item.mac) || !isSupport(item.linux)) return null;
    items.push({ name, windows: item.windows, mac: item.mac, linux: item.linux,
      notes: textField(item.notes, 500) || undefined, alternative: textField(item.alternative, 500) || undefined });
  }
  return items;
}

function bad(message = "Мэдээллээ шалгана уу.") {
  return NextResponse.json({ error: message }, { status: 400 });
}

async function checkAdmin() {
  const user = await getSessionFromCookie();
  return user?.role === "admin" ? null : NextResponse.json({ error: "Хандах эрхгүй." }, { status: user ? 403 : 401 });
}

export async function GET() {
  const denied = await checkAdmin(); if (denied) return denied;
  const db = await readDb();
  return NextResponse.json({
    courses: db.courses,
    projects: db.projects.map(({ id, title, courseCode, summary, repoUrl, authorName }) => ({ id, title, courseCode, summary, repoUrl, authorName })),
    internships: db.internships.map(({ id, company, role, minRating, skills, location, paid }) => ({ id, company, role, minRating, skills, location, paid })),
    professors: professors.map(({ id, name }) => ({ id, name })),
  });
}

export async function POST(req: Request) {
  const denied = await checkAdmin(); if (denied) return denied;
  const body = await readBody(req);
  const data = body.item as Record<string, unknown> | undefined;
  if (!data || typeof data !== "object" || Array.isArray(data)) return bad();
  const db = await readDb();
  const id = textField(body.id, 100);
  if (body.id !== undefined && !id) return bad();
  const missing = () => NextResponse.json({ error: "Бичлэг олдсонгүй." }, { status: 404 });

  switch (body.kind) {
    case "courses": {
      const previous = db.courses.find((item) => item.id === id);
      if (id && !previous) return missing();
      const code = textField(data.code, 24).toUpperCase();
      const name = textField(data.name, 200);
      const department = textField(data.department, 160);
      const description = textField(data.description, 6000);
      const topics = stringList(data.topics, 80, 300);
      const professorIds = stringList(data.professorIds, 30, 90);
      const software = softwareList(data.software);
      const credits = data.credits;
      const semester = data.semester;
      if (!/^[A-Z0-9-]+$/.test(code) || !name || !department || !description || !topics || !professorIds || !software ||
          typeof credits !== "number" || !Number.isFinite(credits) || credits < 0 || credits > 20 ||
          (semester !== "Fall" && semester !== "Spring" && semester !== "Both") ||
          professorIds.some((key) => !professors.some((professor) => professor.id === key))) return bad();
      const nextId = previous?.id ?? code.toLowerCase();
      if (db.courses.some((item) => item.id !== id && (item.code.toUpperCase() === code || item.id === nextId))) return bad("Хичээлийн код давхардсан байна.");
      const course: Course = { id: nextId, code, name, department, description, topics, professorIds, software, credits, semester };
      if (previous) Object.assign(previous, course); else db.courses.push(course);
      break;
    }
    case "projects": {
      const previous = db.projects.find((item) => item.id === id);
      if (id && !previous) return missing();
      const title = textField(data.title, 160);
      const courseCode = textField(data.courseCode, 24);
      const summary = textField(data.summary, 4000);
      const authorName = textField(data.authorName, 160);
      const repoUrl = textField(data.repoUrl, 500);
      if (!title || !courseCode || !summary || !authorName || (repoUrl && !/^https?:\/\//i.test(repoUrl))) return bad();
      const fields = { title, courseCode, summary, authorName, repoUrl: repoUrl || undefined };
      if (previous) Object.assign(previous, fields);
      else db.projects.unshift({ ...fields, id: randomUUID(), authorEmail: "", createdAt: new Date().toISOString(), reviews: [] });
      break;
    }
    case "internships": {
      const previous = db.internships.find((item) => item.id === id);
      if (id && !previous) return missing();
      const company = textField(data.company, 160);
      const role = textField(data.role, 160);
      const location = textField(data.location, 200);
      const skills = stringList(data.skills, 30, 100);
      const { paid, minRating } = data;
      if (!company || !role || !location || !skills || typeof paid !== "boolean" ||
          typeof minRating !== "number" || !Number.isFinite(minRating) || minRating < 0 || minRating > 5) return bad();
      const fields = { company, role, location, skills, paid, minRating };
      if (previous) Object.assign(previous, fields);
      else db.internships.unshift({ ...fields, id: randomUUID(), applicants: [] });
      break;
    }
    default: return bad();
  }
  await writeDb(db);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const denied = await checkAdmin(); if (denied) return denied;
  const body = await readBody(req);
  const kind = body.kind;
  if (kind !== "courses" && kind !== "projects" && kind !== "internships") return bad();
  const db = await readDb();
  const list = db[kind];
  const index = list.findIndex((item) => item.id === body.id);
  if (index < 0) return NextResponse.json({ error: "Бичлэг олдсонгүй." }, { status: 404 });
  list.splice(index, 1);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
