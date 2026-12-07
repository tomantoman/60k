import { getSessionFromCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { readDb, stripPassword, writeDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionFromCookie();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: user ? 403 : 401 });
  }
  const db = await readDb();
  return NextResponse.json({
    users: db.users.map(stripPassword),
    stats: {
      totalUsers: db.users.length,
      pendingBuddies: db.users.filter((u) => u.buddyStatus === "pending").length,
      totalRequests: db.requests.length,
      totalProjects: db.projects.length,
      totalInternships: db.internships.length,
    },
  });
}

export async function PATCH(req: Request) {
  const user = await getSessionFromCookie();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: user ? 403 : 401 });
  }
  const body = (await req.json()) as {
    userId?: string;
    decision?: "approved" | "rejected";
  };

  if (!body.userId || (body.decision !== "approved" && body.decision !== "rejected")) {
    return NextResponse.json({ error: "Буруу хүсэлт." }, { status: 400 });
  }

  const db = await readDb();
  const idx = db.users.findIndex((u) => u.id === body.userId);
  if (idx === -1) {
    return NextResponse.json({ error: "Хэрэглэгч олдсонгүй." }, { status: 404 });
  }

  if (db.users[idx].role !== "student" || db.users[idx].buddyStatus !== "pending") {
    return NextResponse.json({ error: "Шийдвэрлэх хүсэлт алга." }, { status: 409 });
  }

  db.users[idx] = {
    ...db.users[idx],
    buddyStatus: body.decision,
    role: body.decision === "approved" ? "buddy" : db.users[idx].role,
  };

  await writeDb(db);
  return NextResponse.json({ user: stripPassword(db.users[idx]) });
}
