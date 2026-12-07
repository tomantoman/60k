import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/app/api/auth/route";
import { readDb, writeDb } from "@/lib/db";

export function dmChannelId(emailA: string, emailB: string): string {
  const [a, b] = [emailA.toLowerCase(), emailB.toLowerCase()].sort();
  return `dm:${a}__${b}`;
}

function canAccessChannel(channelId: string, userEmail: string, isAdmin: boolean): boolean {
  if (isAdmin || channelId.startsWith("group:")) return true;
  if (channelId.startsWith("dm:")) {
    const participants = channelId.slice(3).split("__");
    return participants.includes(userEmail.toLowerCase());
  }
  return false;
}

export async function GET(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Нэвтэрнэ үү.", messages: [], dmPeers: [] }, { status: 401 });
  }

  const url = new URL(req.url);
  const channelId = url.searchParams.get("channelId") ?? "group:ISM-General";

  if (!canAccessChannel(channelId, user.email, user.role === "admin")) {
    return NextResponse.json({ error: "Энэ чатад хандах эрхгүй.", messages: [] }, { status: 403 });
  }

  const db = await readDb();
  const messages = db.messages.filter((m) => m.channelId === channelId);

  // Collect active DM peers for this user
  const peerEmails = new Set<string>();
  for (const m of db.messages) {
    if (!m.channelId.startsWith("dm:")) continue;
    const parts = m.channelId.slice(3).split("__");
    if (parts.includes(user.email.toLowerCase())) {
      for (const p of parts) {
        if (p !== user.email.toLowerCase()) peerEmails.add(p);
      }
    }
  }

  const dmPeers = Array.from(peerEmails).map((email) => {
    const found = db.users.find((u) => u.email === email);
    return {
      email,
      name: found?.name ?? email,
      role: found?.role ?? "student",
      channelId: dmChannelId(user.email, email),
    };
  });

  return NextResponse.json({ messages, dmPeers });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Нэвтэрнэ үү." }, { status: 401 });
  }

  const body = (await req.json()) as {
    channelId?: string;
    text?: string;
  };

  if (!body.channelId || !body.text?.trim()) {
    return NextResponse.json({ error: "Зурвас хоосон байна." }, { status: 400 });
  }

  if (!canAccessChannel(body.channelId, user.email, user.role === "admin")) {
    return NextResponse.json({ error: "Энэ чатад бичих эрхгүй." }, { status: 403 });
  }

  const db = await readDb();
  const msg = {
    id: `msg-${Date.now()}`,
    channelId: body.channelId,
    senderName: user.name,
    senderEmail: user.email,
    senderRole: user.role,
    text: body.text.trim(),
    createdAt: new Date().toISOString(),
  };
  db.messages.push(msg);
  await writeDb(db);
  return NextResponse.json({ message: msg }, { status: 201 });
}
