import { getSessionFromCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { readDb, writeDb, type ProjectReview } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    projects: db.projects.map((project) => ({
      ...project,
      authorEmail: undefined,
      reviews: project.reviews.map((review) => ({ ...review, professorEmail: undefined })),
    })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
  const body = (await req.json()) as {
    title?: string;
    courseCode?: string;
    summary?: string;
    repoUrl?: string;
  };

  if (!body.title?.trim() || !body.summary?.trim()) {
    return NextResponse.json({ error: "Төслийн нэр, тайлбар болон зохиогчийн нэр шаардлагатай." }, { status: 400 });
  }

  const db = await readDb();
  const project = {
    id: `proj-${Date.now()}`,
    title: body.title.trim(),
    courseCode: (body.courseCode ?? "ISM").trim(),
    authorName: user.name,
    authorEmail: user.email,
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
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
  if (user.role !== "professor" && user.role !== "admin") {
    return NextResponse.json({ error: "Хандах эрхгүй байна." }, { status: 403 });
  }
  const body = (await req.json()) as {
    projectId?: string;
    comment?: string;
    verdict?: ProjectReview["verdict"];
  };

  if (!body.projectId || !body.comment?.trim()) {
    return NextResponse.json({ error: "Үнэлгээний тайлбар бичнэ үү." }, { status: 400 });
  }

  const db = await readDb();
  const idx = db.projects.findIndex((p) => p.id === body.projectId);
  if (idx === -1) {
    return NextResponse.json({ error: "Төсөл олдсонгүй." }, { status: 404 });
  }

  if (body.verdict && !["approved", "needs_work", "featured"].includes(body.verdict)) {
    return NextResponse.json({ error: "Буруу үнэлгээ." }, { status: 400 });
  }

  const review: ProjectReview = {
    id: `rev-${Date.now()}`,
    professorName: user.name,
    professorEmail: user.email,
    comment: body.comment.trim(),
    verdict: body.verdict ?? "approved",
    createdAt: new Date().toISOString(),
  };

  db.projects[idx].reviews.unshift(review);
  await writeDb(db);
  return NextResponse.json({ project: db.projects[idx] });
}
