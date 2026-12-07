import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { readDb, readPersistedDb, stripPassword, writeDb } from "./db";

const COOKIE_NAME = "ufe_ism_session";
const MAX_AGE = 7 * 24 * 60 * 60;

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function readToken() {
  return (await cookies()).get(COOKIE_NAME)?.value;
}

export async function getSessionFromCookie() {
  const token = await readToken();
  if (!token) return null;
  const db = await readPersistedDb();
  const session = db.sessions[digest(token)];
  if (!session || session.expiresAt <= Date.now()) return null;
  const user = db.users.find((account) => account.id === session.userId);
  return user ? stripPassword(user) : null;
}

export async function startSession(response: NextResponse, userId: string) {
  const previousToken = await readToken();
  const token = randomBytes(32).toString("hex");
  const db = await readDb();
  const now = Date.now();
  for (const [key, session] of Object.entries(db.sessions)) {
    if (session.expiresAt <= now) delete db.sessions[key];
  }
  if (previousToken) delete db.sessions[digest(previousToken)];
  db.sessions[digest(token)] = { userId, expiresAt: now + MAX_AGE * 1000 };
  await writeDb(db);
  response.cookies.set(COOKIE_NAME, token, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE,
  });
  return response;
}

export async function endSession(response: NextResponse) {
  const token = await readToken();
  if (token) {
    const db = await readDb();
    const key = digest(token);
    if (db.sessions[key]) {
      delete db.sessions[key];
      await writeDb(db);
    }
  }
  response.cookies.delete(COOKIE_NAME);
  return response;
}
