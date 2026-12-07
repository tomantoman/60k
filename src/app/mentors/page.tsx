import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { ApplyBuddyBox } from "@/components/apply-buddy-box";
import { RequestButton } from "@/components/request-modal";
import { ListContainer, PageHeader, Tag } from "@/components/ui";
import { getBuddyRatings, type SessionUser } from "@/lib/db";
import { getCourses, getMentors } from "@/lib/queries";
import type { Course } from "@/lib/types";

export const metadata: Metadata = { title: "Buddy" };

export default function MentorsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-500">Ачааллаж байна...</div>}>
      <MentorsContent />
    </Suspense>
  );
}

async function MentorsContent() {
  const [mentors, courses, ratings, store] = await Promise.all([
    getMentors(),
    getCourses(),
    getBuddyRatings(),
    cookies(),
  ]);

  let sessionUser: SessionUser | null = null;
  try {
    const raw = store.get("ufe_ism_user")?.value;
    if (raw) sessionUser = JSON.parse(raw) as SessionUser;
  } catch {
    sessionUser = null;
  }

  const courseById = (id: string) => courses.find((c) => c.id === id);

  const ranked = [...mentors].sort((a, b) => {
    const rA = ratings[a.id]?.avg ?? 0;
    const rB = ratings[b.id]?.avg ?? 0;
    if (rB !== rA) return rB - rA;
    const avgA = a.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, a.skills.length);
    const avgB = b.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, b.skills.length);
    return avgB - avgA;
  });

  return (
    <>
      <PageHeader
        title="Buddy"
        subtitle="Тухайн хичээл, ур чадвараараа тэргүүлж буй ахлах курсийн Buddy оюутнууд ба үнэлгээ."
      />

      <ApplyBuddyBox user={sessionUser} />

      <ListContainer>
        {ranked.map((m, idx) => {
          const studentCourses = m.mentorsCourseIds
            .map((id) => courseById(id))
            .filter((c): c is Course => Boolean(c));
          const ratingInfo = ratings[m.id];

          return (
            <div
              key={m.id}
              className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ufe-blue text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <Link
                    href={`/mentors/${m.id}`}
                    className="font-semibold text-ufe-blue hover:underline dark:text-white"
                  >
                    {m.name}
                  </Link>
                  {ratingInfo && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      ★ {ratingInfo.avg}/5 ({ratingInfo.count})
                    </span>
                  )}
                  <span className="text-xs text-zinc-500">
                    {m.program} · {m.year}-р курс
                  </span>
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{m.bio}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {m.skills.map((sk) => (
                    <div
                      key={sk.name}
                      className="flex items-center gap-2 rounded-md border border-black/10 bg-background px-2.5 py-1 text-xs dark:border-white/15"
                    >
                      <span className="font-medium">{sk.name}</span>
                      <span className="font-mono font-bold text-ufe-blue dark:text-ufe-yellow">{sk.level}/5</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                <div className="flex flex-wrap gap-1.5">
                  {studentCourses.map((c) => (
                    <Tag key={c.id}>{c.code}</Tag>
                  ))}
                </div>
                <RequestButton
                  mentorId={m.id}
                  mentorName={m.name}
                  courses={studentCourses.map((c) => ({ code: c.code, name: c.name }))}
                />
              </div>
            </div>
          );
        })}
      </ListContainer>
    </>
  );
}
