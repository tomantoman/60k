import Link from "next/link";
import { RequestButton } from "@/components/request-modal";
import { ListContainer, ListRow, PageHeader, SEMESTER_LABEL, Tag } from "@/components/ui";
import { getCourses, getMentors, getProfessors } from "@/lib/queries";
import type { Course, Support } from "@/lib/types";

function worst(course: Course, os: "windows" | "mac"): Support {
  const levels = course.software.map((s) => s[os]);
  if (levels.includes("none")) return "none";
  if (levels.includes("partial")) return "partial";
  return "native";
}

const OS_TAG: Record<Support, string> = { native: "✓", partial: "~", none: "✗" };

export default async function Home() {
  const [courses, professors, skilledStudents] = await Promise.all([
    getCourses(),
    getProfessors(),
    getMentors(),
  ]);

  const courseById = (id: string) => courses.find((c) => c.id === id);

  // Rank skilled students by highest average skill level
  const rankedStudents = [...skilledStudents].sort((a, b) => {
    const avgA = a.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, a.skills.length);
    const avgB = b.skills.reduce((s, x) => s + x.level, 0) / Math.max(1, b.skills.length);
    return avgB - avgA;
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Мэдээллийн системийн менежмент"
        subtitle="Хичээлийн мэдээлэл, багш нарын заах арга барил, ур чадвартай оюутнуудтай холбогдох портал."
      />

      {/* Quick overview stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/courses"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{courses.length}</div>
          <div className="text-xs text-zinc-500">Нийт хичээл</div>
        </Link>
        <Link
          href="/professors"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{professors.length}</div>
          <div className="text-xs text-zinc-500">Тэнхимийн багш</div>
        </Link>
        <Link
          href="/mentors"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-white">{skilledStudents.length}</div>
          <div className="text-xs text-zinc-500">Ур чадвартай оюутан</div>
        </Link>
        <Link
          href="/requests"
          className="rounded-lg border border-black/10 bg-surface px-4 py-3 transition-colors hover:border-ufe-blue/40 dark:border-white/15"
        >
          <div className="text-xl font-bold text-ufe-blue dark:text-ufe-yellow">Хүсэлт</div>
          <div className="text-xs text-zinc-500">Зөвлөгөө авах / хариулах</div>
        </Link>
      </div>

      {/* Skilled students with inline skill rankings */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ufe-blue dark:text-white">
              Ур чадвартай оюутнууд (Чансаа)
            </h2>
            <p className="text-xs text-zinc-500">
              Ур чадварын үнэлгээг шууд харж, зөвлөгөө авах хүсэлт илгээнэ үү.
            </p>
          </div>
          <Link href="/mentors" className="text-xs font-semibold text-ufe-blue hover:underline dark:text-ufe-yellow">
            Бүгдийг үзэх →
          </Link>
        </div>

        <ListContainer>
          {rankedStudents.map((student, idx) => {
            const studentCourses = student.mentorsCourseIds
              .map((id) => courseById(id))
              .filter((c): c is Course => Boolean(c));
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
                    <span className="text-xs text-zinc-500">
                      {student.program} · {student.year}-р курс
                    </span>
                  </div>

                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{student.bio}</p>

                  {/* Skill rankings directly visible */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {student.skills.map((sk) => (
                      <div
                        key={sk.name}
                        className="flex items-center gap-2 rounded-md border border-black/10 bg-background px-2.5 py-1 text-xs dark:border-white/15"
                      >
                        <span className="font-medium">{sk.name}</span>
                        <span className="font-mono font-bold text-ufe-blue dark:text-ufe-yellow">
                          {sk.level}/5
                        </span>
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
          {courses.slice(0, 6).map((c) => (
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
