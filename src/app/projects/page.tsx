"use client";

import Link from "next/link";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader } from "@/components/ui";
import { useEffect, useState } from "react";
import type { ProjectReview, SessionUser, StudentProject } from "@/lib/db";
import { Avatar } from "@/components/avatar";

type ProjectView = Omit<StudentProject, "reviews"> & { reviews: (ProjectReview & { canEdit: boolean })[] };

const VERDICT_LABEL: Record<ProjectReview["verdict"], { text: string; cls: string }> = {
  approved: { text: "Баталсан", cls: "bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-300" },
  featured: { text: "Онцлох төсөл", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300" },
  needs_work: { text: "Сайжруулах", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
};

export default function ProjectsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [projects, setProjects] = useState<ProjectView[]>([]);
  const [deleteReview, setDeleteReview] = useState<{ projectId: string; id: string }>();
  const [editingReview, setEditingReview] = useState<string>();
  const [reviewError, setReviewError] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("SWE334");
  const [summary, setSummary] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [reviewComment, setReviewComment] = useState<Record<string, string>>({});
  const [reviewVerdict, setReviewVerdict] = useState<Record<string, ProjectReview["verdict"]>>({});

  async function refresh() {
    const res = await fetch("/api/projects");
    if (!res.ok) throw new Error("Төсөл ачаалахад алдаа гарлаа.");
    const data = (await res.json()) as { projects: ProjectView[] };
    setProjects(data.projects);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/auth").then((r) => r.json()), fetch("/api/projects").then((r) => r.json())]).then(
      ([authData, projData]: [{ user: SessionUser | null }, { projects: ProjectView[] }]) => {
        if (!active) return;
        setUser(authData.user);
        setProjects(projData.projects);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        courseCode,
        summary,
        repoUrl,
        authorName: user.name,
        authorEmail: user.email,
      }),
    });
    if (res.ok) {
      setTitle("");
      setSummary("");
      setRepoUrl("");
      setShowAdd(false);
      notify("Төсөл нэмэгдлээ.");
      await refresh();
    }
  }

  async function submitReview(projectId: string) {
    if (!user) return;
    const comment = reviewComment[projectId] ?? "";
    if (!comment.trim()) return;
    const res = await fetch("/api/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        professorName: user.name,
        professorEmail: user.email,
        comment,
        verdict: reviewVerdict[projectId] ?? "approved",
      }),
    });
    if (res.ok) {
      notify("Шүүмж нэмэгдлээ.");
      setReviewComment((p) => ({ ...p, [projectId]: "" }));
      await refresh();
    }
  }

  const canReview = user?.role === "professor" || user?.role === "admin";

  async function changeReview(projectId: string, reviewId: string, form?: FormData) {
    setSavingReview(true);
    setReviewError("");
    try {
      const res = await fetch("/api/projects", {
        method: form ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, reviewId, ...(form && { comment: form.get("comment"), verdict: form.get("verdict") }) }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      await refresh();
      setEditingReview(undefined);
      setDeleteReview(undefined);
      notify(form ? "Шүүмж хадгалагдлаа." : "Шүүмж устлаа.");
    } catch (err) {
      setReviewError(err instanceof Error && err.message ? err.message : "Шүүмж хадгалахад алдаа гарлаа.");
    } finally {
      setSavingReview(false);
    }
  }

  return (
    <div className="portal-enter space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <PageHeader title="Төслийн сан" />
        {user ? (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="rounded-md bg-ufe-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-ufe-blue-deep"
          >
            {showAdd ? "Хаах" : "+ Төсөл нэмэх"}
          </button>
        ) : (
          <Link href="/login" className="rounded-md bg-ufe-blue px-3.5 py-2 text-xs font-semibold text-white">
            Нэвтрэх
          </Link>
        )}
      </div>
      {reviewError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{reviewError}</p>}

      {showAdd && user && (
        <form onSubmit={submitProject} className="space-y-3 portal-panel p-4">
          <h2 className="text-sm font-bold text-ufe-blue dark:text-white">Шинэ төсөл бүртгүүлэх</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Төслийн нэр"
              className="rounded border border-black/15 bg-transparent px-3 py-1.5 text-sm sm:col-span-2 dark:border-white/20"
            />
            <input
              type="text"
              required
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="Хичээлийн код (ж: SWE334)"
              className="rounded border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/20"
            />
          </div>
          <textarea
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Төслийн зорилго, ашиглах технологи..."
            className="w-full rounded border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20"
          />
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="GitHub / Demo холбоос (заавал биш)"
            className="w-full rounded border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/20"
          />
          <button type="submit" className="rounded bg-ufe-blue px-4 py-1.5 text-xs font-semibold text-white">
            Нийтлэх
          </button>
        </form>
      )}

      <div className="portal-panel divide-y divide-(--line)">
        {projects.map((p) => (
          <div key={p.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-ufe-blue/10 px-2 py-0.5 font-mono text-xs font-bold text-ufe-blue dark:bg-white/10 dark:text-blue-200">
                  {p.courseCode}
                </span>
                <h2 className="font-semibold text-ufe-blue dark:text-white">{p.title}</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500"><Avatar name={p.authorName} size="xs" />{p.authorName}</span>
            </div>

            <p className="text-sm text-zinc-600 dark:text-zinc-400">{p.summary}</p>
            {p.repoUrl && (
              <a
                href={p.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-xs text-ufe-blue hover:underline dark:text-blue-300"
              >
                {p.repoUrl} ↗
              </a>
            )}

            {/* Professor reviews */}
            {p.reviews.length > 0 && (
              <div className="space-y-2 pt-1">
                {p.reviews.map((rev) => {
                  const v = VERDICT_LABEL[rev.verdict];
                  return (
                    <div key={rev.id} className="rounded-md bg-black/[.03] p-3 text-xs dark:bg-white/[.05]">
                      <div className="mb-1 flex items-center gap-2">
                        <Avatar name={rev.professorName} size="xs" /><strong className="text-ufe-blue dark:text-white">{rev.professorName}</strong>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${v.cls}`}>{v.text}</span>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300">{rev.comment}</p>
                      {rev.canEdit && (editingReview === rev.id ? (
                        <form className="mt-3 space-y-2" onSubmit={(event) => {
                          event.preventDefault();
                          void changeReview(p.id, rev.id, new FormData(event.currentTarget));
                        }}>
                          <label className="portal-field">Үнэлгээ
                            <select className="portal-control" name="verdict" defaultValue={rev.verdict}>
                              {Object.entries(VERDICT_LABEL).map(([id, label]) => <option key={id} value={id}>{label.text}</option>)}
                            </select>
                          </label>
                          <label className="portal-field">Шүүмж <textarea className="portal-control" required name="comment" maxLength={4000} defaultValue={rev.comment} /></label>
                          <div className="flex gap-2">
                            <button className="portal-small-button" disabled={savingReview}>Хадгалах</button>
                            <button className="portal-small-button" type="button" disabled={savingReview} onClick={() => setEditingReview(undefined)}>Цуцлах</button>
                          </div>
                        </form>
                      ) : (
                        <div className="mt-2 flex gap-2">
                          <button className="portal-small-button" type="button" disabled={savingReview} onClick={() => setEditingReview(rev.id)}>Засах</button>
                          <button className="portal-small-button" type="button" disabled={savingReview} onClick={() => { setReviewError(""); setDeleteReview({ projectId: p.id, id: rev.id }); }}>Устгах</button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {canReview && (
              <div className="flex flex-col gap-2 rounded-md border border-dashed border-ufe-blue/30 p-3 sm:flex-row sm:items-center dark:border-white/20">
                <select
                  value={reviewVerdict[p.id] ?? "approved"}
                  onChange={(e) =>
                    setReviewVerdict((prev) => ({ ...prev, [p.id]: e.target.value as ProjectReview["verdict"] }))
                  }
                  className="rounded border border-black/15 bg-surface px-2 py-1 text-xs dark:border-white/20"
                >
                  <option value="approved">Баталсан</option>
                  <option value="featured">Онцлох төсөл</option>
                  <option value="needs_work">Сайжруулах</option>
                </select>
                <input
                  type="text"
                  value={reviewComment[p.id] ?? ""}
                  onChange={(e) => setReviewComment((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  placeholder="Багшийн шүүмж, зөвлөгөө бичих..."
                  className="flex-1 rounded border border-black/15 bg-transparent px-2.5 py-1 text-xs dark:border-white/20"
                />
                <button
                  type="button"
                  onClick={() => submitReview(p.id)}
                  className="rounded bg-ufe-blue px-3 py-1 text-xs font-semibold text-white hover:bg-ufe-blue-deep"
                >
                  Үнэлгээ илгээх
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      <PortalDialog open={!!deleteReview} title="Шүүмж устгах уу?" onClose={() => { if (!savingReview) setDeleteReview(undefined); }}>
        <p className="mb-4 text-sm">Устгасан шүүмжийг буцааж сэргээх боломжгүй.</p>
        {reviewError && <p role="alert" className="mb-3 text-sm text-red-700">{reviewError}</p>}
        <div className="flex gap-2"><button className="portal-small-button" disabled={savingReview} onClick={() => setDeleteReview(undefined)}>Буцах</button>
          <button className="portal-danger-button" disabled={savingReview} onClick={() => { if (deleteReview) void changeReview(deleteReview.projectId, deleteReview.id); }}>Устгах</button></div>
      </PortalDialog>
    </div>
  );
}
