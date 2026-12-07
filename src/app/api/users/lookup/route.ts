// Private user lookup for chat: never returns the full user list.
//  ?q=<start of an email>  -> at most 5 users whose email starts with q (q must be 3+ characters)
//  ?id=<user id>           -> one user's name (used to open a chat from a Buddy match link)
import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";

const MIN_QUERY = 3;
const MAX_RESULTS = 5;

export async function GET(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү." }, { status: 401 });
  const params = new URL(req.url).searchParams;
  const db = await readDb();

  const id = params.get("id");
  if (id) {
    const found = db.users.find((account) => account.id === id && account.id !== user.id);
    return NextResponse.json({ users: found ? [{ id: found.id, name: found.name, email: found.email }] : [] });
  }

  const q = (params.get("q") ?? "").trim().toLowerCase();
  if (q.length < MIN_QUERY) return NextResponse.json({ users: [] });
  const users = db.users
    .filter((account) => account.id !== user.id && account.email.toLowerCase().startsWith(q))
    .slice(0, MAX_RESULTS)
    .map(({ id, name, email }) => ({ id, name, email }));
  return NextResponse.json({ users });
}
