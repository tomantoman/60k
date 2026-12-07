import { NextResponse } from "next/server";
import { readDb, writeDb, type UserRole } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const channelId = url.searchParams.get("channelId");
  const db = await readDb();
  const messages = channelId
    ? db.messages.filter((m) => m.channelId === channelId)
    : db.messages;
  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    channelId?: string;
    senderName?: string;
    senderEmail?: string;
    senderRole?: UserRole;
    text?: string;
  };

  if (!body.channelId || !body.senderName?.trim() || !body.text?.trim()) {
    return NextResponse.json({ error: "Зурвас хоосон байна." }, { status: 400 });
  }

  const db = await readDb();
  const msg = {
    id: `msg-${Date.now()}`,
    channelId: body.channelId,
    senderName: body.senderName.trim(),
    senderEmail: (body.senderEmail ?? "").trim().toLowerCase(),
    senderRole: body.senderRole ?? "student",
    text: body.text.trim(),
    createdAt: new Date().toISOString(),
  };
  db.messages.push(msg);
  await writeDb(db);
  return NextResponse.json({ message: msg }, { status: 201 });
}
