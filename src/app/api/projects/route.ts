import { NextResponse } from "next/server";
import { readDb, writeDb, type ProjectReview } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ projects: db.projects });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    title?: string;
    courseCode?: string;
    authorName?: string;
    authorEmail?: string;
    summary?: string;
    repoUrl?: string;
  };

  if (!body.title?.trim() || !body.summary?.trim() || !body.authorName?.trim()) {
    return NextResponse.json({ error: "Төслийн нэр, тайлбар болон зохиогчийн нэр шаардлагатай." }, { status: 400 });
  }

  const db = await readDb();
  const project = {
    id: `proj-${Date.now()}`,
    title: body.title.trim(),
    courseCode: (body.courseCode ?? "ISM").trim(),
    authorName: body.authorName.trim(),
    authorEmail: (body.authorEmail ?? "").trim().toLowerCase(),
    summary: body.summary.trim(),
    repoUrl: body.repoUrl?.trim() || undefined,
    reviews: [],
    createdAt: new Date().toISOString(),
  };

  db.projects.unshift(project);
  await writeDb(db);
  return NextResponse.json({ project }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as {
    projectId?: string;
    professorName?: string;
    professorEmail?: string;
    comment?: string;
    verdict?: ProjectReview["verdict"];
  };

  if (!body.projectId || !body.comment?.trim() || !body.professorName?.trim()) {
    return NextResponse.json({ error: "Үнэлгээний тайлбар бичнэ үү." }, { status: 400 });
  }

  const db = await readDb();
  const idx = db.projects.findIndex((p) => p.id === body.projectId);
  if (idx === -1) {
    return NextResponse.json({ error: "Төсөл олдсонгүй." }, { status: 404 });
  }

  const review: ProjectReview = {
    id: `rev-${Date.now()}`,
    professorName: body.professorName.trim(),
    professorEmail: (body.professorEmail ?? "").trim().toLowerCase(),
    comment: body.comment.trim(),
    verdict: body.verdict ?? "approved",
    createdAt: new Date().toISOString(),
  };

  db.projects[idx].reviews.unshift(review);
  await writeDb(db);
  return NextResponse.json({ project: db.projects[idx] });
}
