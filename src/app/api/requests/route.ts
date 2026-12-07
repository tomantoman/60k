import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requestTransitions } from "@/lib/request-status";
import { getSessionFromCookie } from "@/lib/session";
import {
  getBuddyRatings,
  listRequests,
  readDb,
  writeDb,
  type HelpRequest,
  type RequestStatus,
} from "@/lib/db";

export async function GET() {
  const [user, allRequests, ratings] = await Promise.all([
    getSessionFromCookie(),
    listRequests(),
    getBuddyRatings(),
  ]);

  if (!user) {
    return NextResponse.json({ requests: [], ratings }, { status: 401 });
  }

  let requests: HelpRequest[] = [];
  if (user.role === "admin") {
    requests = allRequests;
  } else if (user.role === "buddy") {
    requests = allRequests.filter(
      (r) =>
        r.toMentorId === (user.mentorId ?? user.id) ||
        r.fromEmail === user.email
    );
  } else if (user.role === "student") {
    requests = allRequests.filter((r) => r.fromEmail === user.email);
  }

  return NextResponse.json({ requests, ratings });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionFromCookie();
    if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
    const body = (await req.json()) as {
      toMentorId?: string;
      courseCode?: string;
      helpTypes?: string[];
      message?: string;
    };

    const helpTypes = Array.isArray(body.helpTypes)
      ? body.helpTypes.filter((value) => typeof value === "string" && value.trim())
      : [];
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!body.toMentorId) {
      return NextResponse.json({ error: "Нэр болон имэйл хаягаа оруулна уу." }, { status: 400 });
    }
    if (helpTypes.length === 0 && !message) {
      return NextResponse.json({ error: "Тусламжийн төрлөөс сонгох эсвэл тайлбар бичнэ үү." }, { status: 400 });
    }

    const db = await readDb();
    const buddy = db.users.find((account) => account.role === "buddy" && account.buddyStatus === "approved" && (account.mentorId === body.toMentorId || account.id === body.toMentorId));
    if (!buddy) return NextResponse.json({ error: "Buddy олдсонгүй." }, { status: 404 });
    const item: HelpRequest = {
      id: randomUUID(),
      fromName: user.name,
      fromEmail: user.email,
      toMentorId: buddy.mentorId ?? buddy.id,
      toMentorName: buddy.name,
      courseCode: body.courseCode?.trim() || "ISM",
      helpTypes,
      message: message || helpTypes.join(", "),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    db.requests.unshift(item);
    await writeDb(db);
    return NextResponse.json({ request: item }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Хүсэлт хадгалахад алдаа гарлаа." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Нэвтэрсний дараа өөрчилнө үү." }, { status: 401 });
    }

    const body = (await req.json()) as {
      id?: string;
      status?: RequestStatus;
      reply?: string;
      feedback?: { rating: number; comment: string };
    };

    if (!body.id) {
      return NextResponse.json({ error: "Хүсэлтийн ID шаардлагатай." }, { status: 400 });
    }

    const db = await readDb();
    const idx = db.requests.findIndex((r) => r.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Хүсэлт олдсонгүй." }, { status: 404 });
    }

    const current = db.requests[idx];
    const isTargetBuddy =
      user.role === "admin" ||
      (user.role === "buddy" &&
        current.toMentorId === (user.mentorId ?? user.id));
    const isSender = current.fromEmail === user.email;

    if (!isTargetBuddy && !isSender) {
      return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: 403 });
    }

    const allowed = requestTransitions[current.status] ?? [];
    if ((body.status !== undefined || body.reply !== undefined) && !isTargetBuddy) {
      return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: 403 });
    }
    if ((body.status !== undefined && !allowed.includes(body.status)) || (body.reply !== undefined && !allowed.length)) {
      return NextResponse.json({ error: "Хүсэлтийн төлөвийг өөрчлөх боломжгүй." }, { status: 409 });
    }
    if (body.reply !== undefined && (typeof body.reply !== "string" || body.reply.length > 2000)) {
      return NextResponse.json({ error: "Буруу хариу." }, { status: 400 });
    }
    if (body.feedback && (!isSender || current.status !== "completed" || current.feedback)) {
      return NextResponse.json({ error: "Энэ хүсэлтэд үнэлгээ өгөх боломжгүй." }, { status: 409 });
    }
    if (body.feedback && (!Number.isInteger(body.feedback.rating) || body.feedback.rating < 1 || body.feedback.rating > 5 ||
        typeof body.feedback.comment !== "string" || body.feedback.comment.length > 1000)) {
      return NextResponse.json({ error: "Буруу үнэлгээ." }, { status: 400 });
    }

    db.requests[idx] = {
      ...current,
      ...(isTargetBuddy && body.status ? { status: body.status } : {}),
      ...(isTargetBuddy && body.reply !== undefined ? { reply: body.reply } : {}),
      ...(isSender && body.feedback
        ? {
            feedback: {
              rating: body.feedback.rating,
              comment: body.feedback.comment.trim(),
              createdAt: new Date().toISOString(),
            },
          }
        : {}),
    };

    await writeDb(db);
    return NextResponse.json({ request: db.requests[idx] });
  } catch {
    return NextResponse.json({ error: "Шинэчлэхэд алдаа гарлаа." }, { status: 500 });
  }
}
