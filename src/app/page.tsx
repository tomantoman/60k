import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { LoginPanel } from "@/components/login-panel";
import { RequestButton } from "@/components/request-modal";
import { ListContainer, ListRow, PageHeader, SEMESTER_LABEL, Tag } from "@/components/ui";
import { getBuddyRatings, readDb, type SessionUser } from "@/lib/db";
import { getCourses, getMentors, getProfessors } from "@/lib/queries";
import type { Course, Support } from "@/lib/types";

function worst(course: Course, os: "windows" | "mac"): Support {
  const levels = course.software.map((s) => s[os]);
  if (levels.includes("none")) return "none";
  if (levels.includes("partial")) return "partial";
  return "native";
}

const OS_TAG: Record<Support, string> = { native: "✓", partial: "~", none: "✗" };

export default function Home() {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-500">Ачааллаж байна...</div>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const [db, store] = await Promise.all([readDb(), cookies()]);

  let user: SessionUser | null = null;
  try {
    const raw = store.get("ufe_ism_user")?.value;
    if (raw) {
      const parsed = JSON.parse(raw) as SessionUser;
      user = db.users.find((u) => u.email === parsed.email) ?? parsed;
    }
  } catch {
    user = null;
  }

  // Immediate Login Landing Page when not signed in
  if (!user) {
    return <LoginPanel landing />;
  }

  const [courses, professors, buddies, ratings] = await Promise.all([
    getCourses(),
    getProfessors(),
    getMentors(),
    getBuddyRatings(),
  ]);

  const courseById = (id: string) => courses.find((c) => c.id === id);

  // 1. Professor Dashboard — focused on Төслийн сан & their courses
  if (user.role === "professor") {
    const unreviewed = db.projects.filter((p) => p.reviews.length === 0);
    return (
      <div className="space-y-8">
        <PageHeader
          title={`Сайн байна уу, ${user.name}`}
          subtitle="Багшийн самбар — Төслийн сан болон оюутны бүтээлүүдийг хянаж үнэлгээ өгөх."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Link href="/projects" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{db.projects.length}</div>
            <div className="text-xs text-zinc-500">Төслийн сан</div>
          </Link>
          <Link href="/projects" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-amber-600">{unreviewed.length}</div>
            <div className="text-xs text-zinc-500">Шүүмж хүлээж буй</div>
          </Link>
          <Link href="/courses" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{courses.length}</div>
            <div className="text-xs text-zinc-500">Тэнхимийн хичээл</div>
          </Link>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ufe-blue dark:text-white">Төслийн сан — Шинэ төслүүд</h2>
            <Link href="/projects" className="text-xs font-semibold text-ufe-blue hover:underline dark:text-ufe-yellow">
              Төслийн сан руу орох →
            </Link>
          </div>
          <ListContainer>
            {db.projects.map((p) => (
              <ListRow key={p.id} href="/projects">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ufe-blue dark:text-ufe-yellow">{p.courseCode}</span>
                    <h3 className="font-semibold">{p.title}</h3>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{p.summary}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-zinc-500">
                  {p.reviews.length > 0 ? `${p.reviews.length} шүүмжтэй` : "Шүүмж хүлээж буй"}
                </span>
              </ListRow>
            ))}
          </ListContainer>
        </section>
      </div>
    );
  }

  // 2. Buddy Dashboard — incoming requests, rating, & internships
  if (user.role === "buddy") {
    const incoming = db.requests.filter(
      (r) => (user.mentorId && r.toMentorId === user.mentorId) || r.toMentorName === user.name
    );
    const pendingCount = incoming.filter((r) => r.status === "pending").length;
    const myRating = user.mentorId && ratings[user.mentorId] ? ratings[user.mentorId].avg : 4.5;
    const eligibleInternships = db.internships.filter((i) => myRating >= i.minRating);

    return (
      <div className="space-y-8">
        <PageHeader
          title={`Buddy самбар — ${user.name}`}
          subtitle="Танд ирсэн тусламжийн хүсэлтүүд, таны үнэлгээ болон дадлагын боломжууд."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link href="/requests" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-amber-600">{pendingCount}</div>
            <div className="text-xs text-zinc-500">Шинэ хүсэлт</div>
          </Link>
          <Link href="/requests" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{incoming.length}</div>
            <div className="text-xs text-zinc-500">Нийт хүсэлт</div>
          </Link>
          <div className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-ufe-yellow">★ {myRating}/5</div>
            <div className="text-xs text-zinc-500">Таны Buddy үнэлгээ</div>
          </div>
          <Link href="/internships" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-green-700 dark:text-green-400">{eligibleInternships.length}</div>
            <div className="text-xs text-zinc-500">Боломжит дадлага</div>
          </Link>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ufe-blue dark:text-white">Танд ирсэн хүсэлтүүд</h2>
            <Link href="/requests" className="text-xs font-semibold text-ufe-blue hover:underline dark:text-ufe-yellow">
              Бүх хүсэлт →
            </Link>
          </div>
          {incoming.length === 0 ? (
            <p className="text-sm text-zinc-500">Одоогоор ирсэн хүсэлт алга.</p>
          ) : (
            <ListContainer>
              {incoming.slice(0, 5).map((r) => (
                <ListRow key={r.id} href="/requests">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-ufe-blue dark:text-ufe-yellow">{r.courseCode}</span>
                      <span className="font-semibold">{r.fromName}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{r.message}</p>
                  </div>
                  <Tag>{r.status}</Tag>
                </ListRow>
              ))}
            </ListContainer>
          )}
        </section>
      </div>
    );
  }

  // 3. Admin Dashboard
  if (user.role === "admin") {
    const pendingBuddies = db.users.filter((u) => u.buddyStatus === "pending");
    return (
      <div className="space-y-8">
        <PageHeader
          title="Админ хяналтын самбар"
          subtitle="Buddy хүсэлтүүдийг баталгаажуулах болон системийн ерөнхий мэдээлэл."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link href="/admin" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-amber-600">{pendingBuddies.length}</div>
            <div className="text-xs text-zinc-500">Хүлээгдэж буй Buddy</div>
          </Link>
          <div className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{db.users.length}</div>
            <div className="text-xs text-zinc-500">Нийт хэрэглэгч</div>
          </div>
          <Link href="/requests" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{db.requests.length}</div>
            <div className="text-xs text-zinc-500">Нийт хүсэлт</div>
          </Link>
          <Link href="/projects" className="rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
            <div className="text-2xl font-bold text-ufe-blue dark:text-white">{db.projects.length}</div>
            <div className="text-xs text-zinc-500">Төслийн сан</div>
          </Link>
        </div>
        <Link
          href="/admin"
          className="inline-block rounded-md bg-ufe-blue px-4 py-2 text-sm font-semibold text-white hover:bg-ufe-blue-deep"
        >
          Админ самбар руу орох →
        </Link>
      </div>
    );
  }

  // 4. Student Dashboard — Buddies + Study Match + Courses
  const rankedBuddies = [...buddies].sort((a, b) => {
    const rA = ratings[a.id]?.avg ?? 0;
    const rB = ratings[b.id]?.avg ?? 0;
    if (rB !== rA) return rB - rA;
    const avgA = a.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, a.skills.length);
    const avgB = b.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, b.skills.length);
    return avgB - avgA;
  });

  const myRequestsCount = db.requests.filter((r) => r.fromEmail === user.email).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Сайн байна уу, ${user.name}`}
        subtitle="Хичээлээ судлах, Buddy-с тусламж авах болон хамт суралцах оюутнуудтай холбогдох самбар."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/courses"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{courses.length}</div>
          <div className="text-xs text-zinc-500">Хичээлүүд</div>
        </Link>
        <Link
          href="/professors"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{professors.length}</div>
          <div className="text-xs text-zinc-500">Багш нар</div>
        </Link>
        <Link
          href="/requests"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{myRequestsCount}</div>
          <div className="text-xs text-zinc-500">Миний хүсэлт</div>
        </Link>
        <Link
          href="/match"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-ufe-yellow">{db.studyProfiles.length}</div>
          <div className="text-xs text-zinc-500">Хамт суралцах</div>
        </Link>
      </div>

      {/* Buddies with inline skill rankings */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ufe-blue dark:text-white">Buddy оюутнууд (Чансаа)</h2>
            <p className="text-xs text-zinc-500">Ур чадварын үнэлгээг шууд харж, хүсэлт илгээнэ үү.</p>
          </div>
          <Link href="/mentors" className="text-xs font-semibold text-ufe-blue hover:underline dark:text-ufe-yellow">
            Бүгдийг үзэх →
          </Link>
        </div>

        <ListContainer>
          {rankedBuddies.map((student, idx) => {
            const studentCourses = student.mentorsCourseIds
              .map((id) => courseById(id))
              .filter((c): c is Course => Boolean(c));
            const ratingInfo = ratings[student.id];

            return (
              <div
                key={student.id}
                className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ufe-blue text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <Link
                      href={`/mentors/${student.id}`}
                      className="font-semibold text-ufe-blue hover:underline dark:text-white"
                    >
                      {student.name}
                    </Link>
                    {ratingInfo && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                        ★ {ratingInfo.avg}/5 ({ratingInfo.count})
                      </span>
                    )}
                    <span className="text-xs text-zinc-500">
                      {student.program} · {student.year}-р курс
                    </span>
                  </div>

                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{student.bio}</p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {student.skills.map((sk) => (
                      <div
                        key={sk.name}
                        className="flex items-center gap-2 rounded-md border border-black/10 bg-background px-2.5 py-1 text-xs dark:border-white/15"
                      >
                        <span className="font-medium">{sk.name}</span>
                        <span className="font-mono font-bold text-ufe-blue dark:text-ufe-yellow">{sk.level}/5</span>
                        <span className="h-1.5 w-10 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                          <span
                            className="block h-full rounded-full bg-ufe-blue dark:bg-ufe-yellow"
                            style={{ width: `${sk.level * 20}%` }}
                          />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                  <div className="flex flex-wrap gap-1">
                    {studentCourses.map((c) => (
                      <Tag key={c.id}>{c.code}</Tag>
                    ))}
                  </div>
                  <RequestButton
                    mentorId={student.id}
                    mentorName={student.name}
                    courses={studentCourses.map((c) => ({ code: c.code, name: c.name }))}
                  />
                </div>
              </div>
            );
          })}
        </ListContainer>
      </section>

      {/* Courses preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ufe-blue dark:text-white">Үндсэн хичээлүүд</h2>
          <Link href="/courses" className="text-xs font-semibold text-ufe-blue hover:underline dark:text-ufe-yellow">
            Бүх {courses.length} хичээл →
          </Link>
        </div>

        <ListContainer>
          {courses.slice(0, 5).map((c) => (
            <ListRow key={c.id} href={`/courses/${c.id}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-ufe-blue dark:text-ufe-yellow">{c.code}</span>
                  <h3 className="font-semibold">{c.name}</h3>
                </div>
                <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{c.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <span className="text-zinc-500">
                  {c.credits} кр · {SEMESTER_LABEL[c.semester]}
                </span>
                <Tag>Windows {OS_TAG[worst(c, "windows")]}</Tag>
                <Tag>Mac {OS_TAG[worst(c, "mac")]}</Tag>
              </div>
            </ListRow>
          ))}
        </ListContainer>
      </section>
    </div>
  );
}
