import { NextResponse } from "next/server";
import { createRequest, listRequests, updateRequest, type RequestStatus } from "@/lib/db";

export async function GET() {
  const requests = await listRequests();
  return NextResponse.json({ requests });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    fromName?: string;
    fromEmail?: string;
    toMentorId?: string;
    toMentorName?: string;
    courseCode?: string;
    message?: string;
  };

  if (!body.fromName?.trim() || !body.fromEmail?.trim() || !body.toMentorId || !body.message?.trim()) {
    return NextResponse.json({ error: "Бүх талбарыг бүрэн бөглөнө үү." }, { status: 400 });
  }

  const created = await createRequest({
    fromName: body.fromName.trim(),
    fromEmail: body.fromEmail.trim(),
    toMentorId: body.toMentorId,
    toMentorName: body.toMentorName?.trim() || body.toMentorId,
    courseCode: body.courseCode?.trim() || "ISM",
    message: body.message.trim(),
  });

  return NextResponse.json({ request: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as {
    id?: string;
    status?: RequestStatus;
    reply?: string;
  };

  if (!body.id) {
    return NextResponse.json({ error: "Хүсэлтийн ID шаардлагатай." }, { status: 400 });
  }

  const updated = await updateRequest(body.id, {
    status: body.status,
    reply: body.reply,
  });

  if (!updated) {
    return NextResponse.json({ error: "Хүсэлт олдсонгүй." }, { status: 404 });
  }

  return NextResponse.json({ request: updated });
}
