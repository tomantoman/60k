import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, textField } from "@/lib/api-input";
import { readDb, writeDb, type FeedbackTicket } from "@/lib/db";
import { isDemoLoginEnabled } from "@/lib/demo-mode";
import { getSessionFromCookie } from "@/lib/session";

export async function GET(req: Request) {
  const user = await getSessionFromCookie();
  const demo = isDemoLoginEnabled();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү.", demo }, { status: 401 });
  const adminInbox = new URL(req.url).searchParams.get("scope") === "admin";
  if (adminInbox && user.role !== "admin") return NextResponse.json({ error: "Админ эрх шаардлагатай.", demo }, { status: 403 });
  const db = await readDb();
  const tickets = adminInbox ? db.tickets : db.tickets.filter((ticket) => ticket.accountId === user.id);
  return NextResponse.json({ tickets, demo });
}

export async function POST(req: Request) {
  const body = await readBody(req);
  const category = body.category;
  const subject = textField(body.subject, 120);
  const message = textField(body.message, 3000);
  if ((category !== "feedback" && category !== "grievance") || !subject || !message) {
    return NextResponse.json({ error: "Төрөл, гарчиг, тайлбараа бөглөнө үү." }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ error: "Энэ хүсэлтийг илгээх боломжгүй." }, { status: 400 });
  const user = await getSessionFromCookie();
  const db = await readDb();
  const ticket: FeedbackTicket = {
    id: randomUUID(), accountId: user?.id, category, subject, message, status: "open", createdAt: new Date().toISOString(),
  };
  db.tickets.unshift(ticket);
  await writeDb(db);
  return NextResponse.json({ id: ticket.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getSessionFromCookie();
  if (user?.role !== "admin") return NextResponse.json({ error: "Хандах эрхгүй." }, { status: user ? 403 : 401 });
  const body = await readBody(req);
  const status = body.status;
  if ((status !== "open" && status !== "resolved") || (body.response !== undefined &&
      (typeof body.response !== "string" || body.response.trim().length > 3000))) {
    return NextResponse.json({ error: "Хариу болон төлөвийг шалгана уу." }, { status: 400 });
  }
  const db = await readDb();
  const ticket = db.tickets.find((item) => item.id === body.id);
  if (!ticket) return NextResponse.json({ error: "Бичлэг олдсонгүй." }, { status: 404 });
  ticket.status = status;
  if (typeof body.response === "string") ticket.response = body.response.trim() || undefined;
  await writeDb(db);
  return NextResponse.json({ ticket });
}
