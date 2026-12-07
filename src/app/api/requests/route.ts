import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/app/api/auth/route";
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
        (user.mentorId && r.toMentorId === user.mentorId) ||
        r.toMentorName === user.name ||
        r.fromEmail === user.email
    );
  } else if (user.role === "student") {
    requests = allRequests.filter((r) => r.fromEmail === user.email);
  }

  return NextResponse.json({ requests, ratings });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      fromName?: string;
      fromEmail?: string;
      toMentorId?: string;
      toMentorName?: string;
      courseCode?: string;
      helpTypes?: string[];
      message?: string;
    };

    const helpTypes = Array.isArray(body.helpTypes) ? body.helpTypes.filter(Boolean) : [];
    const message = (body.message ?? "").trim();

    if (!body.fromName?.trim() || !body.fromEmail?.trim() || !body.toMentorId) {
      return NextResponse.json({ error: "Нэр болон имэйл хаягаа оруулна уу." }, { status: 400 });
    }
    if (helpTypes.length === 0 && !message) {
      return NextResponse.json({ error: "Тусламжийн төрлөөс сонгох эсвэл тайлбар бичнэ үү." }, { status: 400 });
    }

    const db = await readDb();
    const item: HelpRequest = {
      id: `req-${Date.now()}`,
      fromName: body.fromName.trim(),
      fromEmail: body.fromEmail.trim().toLowerCase(),
      toMentorId: body.toMentorId,
      toMentorName: body.toMentorName?.trim() || body.toMentorId,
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
        ((user.mentorId && current.toMentorId === user.mentorId) || current.toMentorName === user.name));
    const isSender = current.fromEmail === user.email;

    if (!isTargetBuddy && !isSender) {
      return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: 403 });
    }

    db.requests[idx] = {
      ...current,
      ...(isTargetBuddy && body.status ? { status: body.status } : {}),
      ...(isTargetBuddy && body.reply !== undefined ? { reply: body.reply } : {}),
      ...(isSender && body.feedback
        ? {
            feedback: {
              rating: Math.min(5, Math.max(1, Number(body.feedback.rating) || 5)),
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
