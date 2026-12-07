import { NextResponse } from "next/server";
import { readDb, stripPassword, writeDb } from "@/lib/db";

export async function GET() {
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
  const body = (await req.json()) as {
    userId?: string;
    decision?: "approved" | "rejected";
  };

  if (!body.userId || !body.decision) {
    return NextResponse.json({ error: "Буруу хүсэлт." }, { status: 400 });
  }

  const db = await readDb();
  const idx = db.users.findIndex((u) => u.id === body.userId);
  if (idx === -1) {
    return NextResponse.json({ error: "Хэрэглэгч олдсонгүй." }, { status: 404 });
  }

  db.users[idx] = {
    ...db.users[idx],
    buddyStatus: body.decision,
    role: body.decision === "approved" ? "buddy" : db.users[idx].role,
  };

  await writeDb(db);
  return NextResponse.json({ user: stripPassword(db.users[idx]) });
}
