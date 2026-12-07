import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { isSeedAccount, readDb, readPersistedDb, stripPassword, writeDb } from "./db";
import { isDemoDeployment } from "./demo-mode";

const COOKIE_NAME = "ufe_ism_session";
const MAX_AGE = 7 * 24 * 60 * 60;
const DEMO_PREFIX = "demo:";

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function readToken() {
  return (await cookies()).get(COOKIE_NAME)?.value;
}

export async function getSessionFromCookie() {
  const token = await readToken();
  if (!token) return null;

  // In an isolated demo deployment, every visitor can select a seeded identity.
  if (token.startsWith(DEMO_PREFIX)) {
    const userId = token.slice(DEMO_PREFIX.length);
    if (!isDemoDeployment() || !isSeedAccount(userId)) return null;
    const db = await readPersistedDb();
    const user = db.users.find((account) => account.id === userId);
    return user ? stripPassword(user) : null;
  }

  const db = await readPersistedDb();
  const session = db.sessions[digest(token)];
  if (!session || session.expiresAt <= Date.now()) return null;
  const user = db.users.find((account) => account.id === session.userId);
  return user ? stripPassword(user) : null;
}

function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE_NAME, token, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE,
  });
  return response;
}

export function startPublicDemoSession(response: NextResponse, userId: string) {
  if (!isDemoDeployment() || !isSeedAccount(userId)) {
    throw new Error("Public demo sign-in requires a seeded account in demo mode.");
  }
  return setSessionCookie(response, DEMO_PREFIX + userId);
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
  return setSessionCookie(response, token);
}

export async function endSession(response: NextResponse) {
  const token = await readToken();
  if (token && !token.startsWith(DEMO_PREFIX)) {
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
