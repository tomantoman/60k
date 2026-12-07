import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, stringList, textField } from "@/lib/api-input";
import { readDb, writeDb } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";

function dmId(a: string, b: string) { return "direct:" + [a, b].sort().join(":"); }

function participantIds(db: Awaited<ReturnType<typeof readDb>>, channel: string) {
  if (channel.startsWith("direct:")) return channel.slice(7).split(":");
  if (!channel.startsWith("dm:")) return [];
  return channel.slice(3).split("__").flatMap((email) => db.users.find((account) => account.email === email)?.id ?? []);
}

function canAccess(db: Awaited<ReturnType<typeof readDb>>, channelId: string, user: { id: string }) {
  if (channelId.startsWith("group:")) return db.groups.some((group) => group.id === channelId && group.memberIds.includes(user.id));
  const members = participantIds(db, channelId);
  return members.length === 2 && members[0] !== members[1] && members.includes(user.id)
    && members.every((id) => db.users.some((account) => account.id === id))
    && channelId === dmId(members[0], members[1]);
}

export async function GET(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү." }, { status: 401 });
  const channelId = new URL(req.url).searchParams.get("channelId");
  const db = await readDb();
  if (channelId && !canAccess(db, channelId, user)) {
    return NextResponse.json({ error: "Энэ чатад хандах эрхгүй." }, { status: 403 });
  }
  const groups = db.groups.filter((group) => group.memberIds.includes(user.id));
  const peers = new Set(db.messages.flatMap((message) => {
    const members = participantIds(db, message.channelId);
    return members.includes(user.id) ? members.filter((id) => id !== user.id) : [];
  }));
  const messages = channelId ? db.messages.filter((message) => {
    if (message.channelId === channelId) return true;
    if (!message.channelId.startsWith("dm:")) return false;
    const members = participantIds(db, message.channelId);
    return members.length === 2 && dmId(members[0], members[1]) === channelId;
  }).slice(-100) : [];
  return NextResponse.json({
    groups: groups.map(({ id, name, memberIds }) => ({ id, name, count: memberIds.length })),
    dmPeers: db.users.filter((account) => peers.has(account.id)).map(({ id, name }) => ({ id: dmId(id, user.id), name })),
    messages: messages.map(({ id, senderName, senderEmail, text, createdAt }) => ({ id, senderName, text, createdAt, mine: user.email === senderEmail })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү." }, { status: 401 });
  const body = await readBody(req);
  const db = await readDb();
  if (body.action === "createGroup") {
    const name = textField(body.name, 60);
    const invited = stringList(body.memberIds, 24, 96);
    if (!name || !invited?.length || invited.includes(user.id) || invited.some((id) => !db.users.some((account) => account.id === id))) {
      return NextResponse.json({ error: "Бүлгийн нэр болон гишүүдээ сонгоно уу." }, { status: 400 });
    }
    const group = { id: "group:" + randomUUID(), name, memberIds: [user.id, ...invited] };
    db.groups.push(group);
    await writeDb(db);
    return NextResponse.json({ group: { id: group.id, name, count: group.memberIds.length } }, { status: 201 });
  }

  const channelId = textField(body.channelId, 640);
  if (!canAccess(db, channelId, user)) return NextResponse.json({ error: "Энэ чатад хандах эрхгүй." }, { status: 403 });

  if (body.action === "leaveGroup") {
    const group = db.groups.find((item) => item.id === channelId);
    if (!group) return NextResponse.json({ error: "Бүлэг олдсонгүй." }, { status: 404 });
    group.memberIds = group.memberIds.filter((id) => id !== user.id);
    if (!group.memberIds.length) db.groups = db.groups.filter((item) => item.id !== channelId);
    await writeDb(db);
    return NextResponse.json({ ok: true });
  }

  const text = textField(body.text, 2000);
  if (body.action !== "send" || !text) return NextResponse.json({ error: "Зурвасаа бичнэ үү." }, { status: 400 });
  const message = {
    id: randomUUID(), channelId, senderName: user.name, senderEmail: user.email,
    senderRole: user.role, text, createdAt: new Date().toISOString(),
  };
  db.messages.push(message);
  await writeDb(db);
  return NextResponse.json({ ok: true }, { status: 201 });
}
