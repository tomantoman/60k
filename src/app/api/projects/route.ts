import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readBody, textField } from "@/lib/api-input";
import { readDb, writeDb, type ProjectReview, type SessionUser, type StudentProject } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/session";

function canEdit(review: ProjectReview, user: SessionUser | null) {
  return user?.role === "admin" || (user?.role === "professor" && review.professorEmail === user.email);
}

function projectView(project: StudentProject, user: SessionUser | null) {
  return {
    ...project,
    authorEmail: undefined,
    reviews: project.reviews.map((review) => ({ ...review, professorEmail: undefined, canEdit: canEdit(review, user) })),
  };
}

export async function GET() {
  const [db, user] = await Promise.all([readDb(), getSessionFromCookie()]);
  return NextResponse.json({ projects: db.projects.map((project) => projectView(project, user)) });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
  const body = await readBody(req);
  const title = textField(body.title, 160);
  const summary = textField(body.summary, 4000);
  const repoUrl = textField(body.repoUrl, 500);
  if (!title || !summary || (repoUrl && !/^https?:\/\//i.test(repoUrl))) {
    return NextResponse.json({ error: "Төслийн нэр, тайлбар болон холбоосоо шалгана уу." }, { status: 400 });
  }
  const db = await readDb();
  const project: StudentProject = { id: randomUUID(), title, summary, repoUrl: repoUrl || undefined,
    courseCode: textField(body.courseCode, 24) || "ISM", authorName: user.name, authorEmail: user.email,
    reviews: [], createdAt: new Date().toISOString() };
  db.projects.unshift(project);
  await writeDb(db);
  return NextResponse.json({ project: projectView(project, user) }, { status: 201 });
}

async function changeReview(req: Request, remove: boolean) {
  const user = await getSessionFromCookie();
  if (user?.role !== "professor" && user?.role !== "admin") {
    return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: user ? 403 : 401 });
  }
  const body = await readBody(req);
  const db = await readDb();
  const project = db.projects.find((item) => item.id === body.projectId);
  if (!project) return NextResponse.json({ error: "Төсөл олдсонгүй." }, { status: 404 });

  const review = project.reviews.find((item) => item.id === body.reviewId);
  if ((remove || body.reviewId !== undefined) && !review) {
    return NextResponse.json({ error: "Шүүмж олдсонгүй." }, { status: 404 });
  }
  if (review && !canEdit(review, user)) return NextResponse.json({ error: "Энэ шүүмжийг өөрчлөх эрхгүй." }, { status: 403 });

  if (remove) {
    project.reviews = project.reviews.filter((item) => item !== review);
  } else {
    const comment = textField(body.comment, 4000);
    const verdict = body.verdict ?? "approved";
    if (!comment || (verdict !== "approved" && verdict !== "needs_work" && verdict !== "featured")) {
      return NextResponse.json({ error: "Шүүмж болон үнэлгээгээ шалгана уу." }, { status: 400 });
    }
    if (review) Object.assign(review, { comment, verdict });
    else project.reviews.unshift({ id: randomUUID(), professorName: user.name, professorEmail: user.email,
      comment, verdict, createdAt: new Date().toISOString() });
  }
  await writeDb(db);
  return NextResponse.json({ project: projectView(project, user) });
}

export function PATCH(req: Request) { return changeReview(req, false); }
export function DELETE(req: Request) { return changeReview(req, true); }
