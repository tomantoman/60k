import { promises as fs } from "node:fs";
import path from "node:path";

export type UserRole = "student" | "skilled";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  /** Linked skilled-student profile id from mock-data.ts, when role === "skilled" */
  mentorId?: string;
}

export type RequestStatus = "pending" | "accepted" | "completed" | "declined";

export interface HelpRequest {
  id: string;
  fromName: string;
  fromEmail: string;
  toMentorId: string;
  toMentorName: string;
  courseCode: string;
  message: string;
  status: RequestStatus;
  reply?: string;
  createdAt: string;
}

interface DbSchema {
  requests: HelpRequest[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "db.json");

const INITIAL_DB: DbSchema = {
  requests: [
    {
      id: "req-1",
      fromName: "Э.Цогт-Очир",
      fromEmail: "b25fa1789@ufe.edu.mn",
      toMentorId: "m-tuvshin",
      toMentorName: "Б.Түвшинбаяр",
      courseCode: "DBM121",
      message: "SQL JOIN болон нормчлолын (3NF) даалгавар дээр зөвлөгөө авч болох уу?",
      status: "accepted",
      reply: "Болно шүү! Мягмар гарагт 16:30-аас B702 хавьцаа уулзъя.",
      createdAt: "2026-12-06T10:30:00.000Z",
    },
    {
      id: "req-2",
      fromName: "М.Сарнай",
      fromEmail: "b25fa1412@ufe.edu.mn",
      toMentorId: "m-nomin",
      toMentorName: "Э.Номин-Эрдэнэ",
      courseCode: "CGR431",
      message: "Figma дээр auto-layout болон дизайн системээ яаж цэгцтэй хийх вэ?",
      status: "pending",
      createdAt: "2026-12-07T04:15:00.000Z",
    },
  ],
};

export const DEMO_USERS: SessionUser[] = [
  {
    id: "u-student-1",
    name: "Э.Цогт-Очир",
    email: "b25fa1789@ufe.edu.mn",
    role: "student",
  },
  {
    id: "u-skilled-tuvshin",
    name: "Б.Түвшинбаяр",
    email: "tuvshin@ufe.edu.mn",
    role: "skilled",
    mentorId: "m-tuvshin",
  },
  {
    id: "u-skilled-nomin",
    name: "Э.Номин-Эрдэнэ",
    email: "b23fa1042@ufe.edu.mn",
    role: "skilled",
    mentorId: "m-nomin",
  },
];

async function ensureDb(): Promise<DbSchema> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(raw) as DbSchema;
  } catch {
    await fs.mkdir(DB_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(INITIAL_DB, null, 2), "utf8");
    return INITIAL_DB;
  }
}

async function writeDb(db: DbSchema): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export async function listRequests(): Promise<HelpRequest[]> {
  const db = await ensureDb();
  return [...db.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createRequest(
  input: Omit<HelpRequest, "id" | "status" | "createdAt">
): Promise<HelpRequest> {
  const db = await ensureDb();
  const item: HelpRequest = {
    ...input,
    id: `req-${Date.now()}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  db.requests.unshift(item);
  await writeDb(db);
  return item;
}

export async function updateRequest(
  id: string,
  patch: { status?: RequestStatus; reply?: string }
): Promise<HelpRequest | null> {
  const db = await ensureDb();
  const idx = db.requests.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  db.requests[idx] = { ...db.requests[idx], ...patch };
  await writeDb(db);
  return db.requests[idx];
}
