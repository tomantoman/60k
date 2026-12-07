import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { isSeedAccount, readDb, readPersistedDb, stripPassword, writeDb, type SessionUser } from "./db";
import { isDemoDeployment } from "./demo-mode";

const COOKIE_NAME = "ufe_ism_session";
const MAX_AGE = 7 * 24 * 60 * 60;
const DEMO_PREFIX = "demo:";
/**
 * Demo deployments (Vercel) run several instances, each with its own temporary db file, so a
 * session stored in one instance's file is unknown to the others. In demo mode the signed-in
 * user is therefore carried in a signed cookie, and an instance that has never seen the
 * account re-creates it. Set UNIHUB_SESSION_SECRET in Vercel to a long random string.
 */
const SIGNED_PREFIX = "acct:";

function sessionSecret() {
  return process.env.UNIHUB_SESSION_SECRET || process.env.UNIHUB_ADMIN_PASSWORD || "ufe-ism-demo-only-secret";
}

function sign(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function signedToken(user: SessionUser) {
  const payload = Buffer.from(JSON.stringify({ user, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${SIGNED_PREFIX}${payload}.${sign(payload)}`;
}

function readSignedToken(token: string): SessionUser | null {
  const [payload, signature] = token.slice(SIGNED_PREFIX.length).split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { user: SessionUser; exp: number };
    return data.exp > Date.now() && data.user?.id && data.user.email ? data.user : null;
  } catch {
    return null;
  }
}

async function userFromSignedToken(token: string) {
  const fromCookie = readSignedToken(token);
  if (!fromCookie) return null;
  const db = await readDb();
  const local = db.users.find((account) => account.id === fromCookie.id);
  if (local) return stripPassword(local);
  if (isSeedAccount(fromCookie.id)) return null;
  // Unknown on this instance: re-create the account (as a student, without a usable password).
  const account = { ...fromCookie, role: "student" as const, buddyStatus: "none" as const, password: "!" };
  if (!db.users.some((user) => user.email === account.email)) {
    db.users.push(account);
    await writeDb(db);
  }
  return stripPassword(account);
}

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

  if (token.startsWith(SIGNED_PREFIX)) return isDemoDeployment() ? userFromSignedToken(token) : null;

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
  if (isDemoDeployment()) {
    const user = (await readDb()).users.find((account) => account.id === userId);
    if (user) return setSessionCookie(response, signedToken(stripPassword(user)));
  }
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
  if (token && !token.startsWith(DEMO_PREFIX) && !token.startsWith(SIGNED_PREFIX)) {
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
