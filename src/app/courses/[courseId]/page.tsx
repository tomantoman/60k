import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, PageHeader, SEMESTER_LABEL, Section, SupportCell, Tag } from "@/components/ui";
import { getCourse, getCourses, getMentorsForCourse, getProfessorsByIds } from "@/lib/queries";

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.map((c) => ({ courseId: c.id }));
}

export default function CoursePage({ params }: PageProps<"/courses/[courseId]">) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-(--muted)">Ачааллаж байна…</p>}>
      <CourseDetails params={params} />
    </Suspense>
  );
}

async function CourseDetails({ params }: Pick<PageProps<"/courses/[courseId]">, "params">) {
  const { courseId } = await params;
  const course = await getCourse(courseId);
  if (!course) notFound();

  const [professors, mentors] = await Promise.all([
    getProfessorsByIds(course.professorIds),
    getMentorsForCourse(course.id),
  ]);

  return (
    <>
      <p className="mb-2 text-sm text-zinc-500">
        <Link href="/courses" className="hover:underline">← Хичээлүүд</Link>
      </p>
      <PageHeader title={`${course.code}: ${course.name}`} subtitle={course.description} />
      <div className="flex flex-wrap gap-2">
        <Tag>{course.department}</Tag>
        <Tag>{course.credits} кредит</Tag>
        <Tag>{SEMESTER_LABEL[course.semester]}</Tag>
      </div>

      <Section title="Сэдвүүд">
        <ul className="list-disc pl-5 text-sm">
          {course.topics.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Section>

      <Section title="Програм ба үйлдлийн системийн нийцтэй байдал">
        <div className="overflow-x-auto rounded-lg border border-black/10 bg-surface p-4 dark:border-white/15">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 dark:border-white/15">
              <tr>
                <th className="py-2 pr-4">Програм</th>
                <th className="py-2 pr-4">Windows</th>
                <th className="py-2 pr-4">macOS</th>
                <th className="py-2">Тэмдэглэл / орлуулах програм</th>
              </tr>
            </thead>
            <tbody>
              {course.software.map((s) => (
                <tr key={s.name} className="border-b border-black/5 align-top last:border-0 dark:border-white/10">
                  <td className="py-2 pr-4 font-medium">{s.name}</td>
                  <td className="py-2 pr-4"><SupportCell value={s.windows} /></td>
                  <td className="py-2 pr-4"><SupportCell value={s.mac} /></td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {s.notes}
                    {s.alternative && <div>Орлуулах: {s.alternative}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Багш нар">
        <div className="grid gap-3 sm:grid-cols-2">
          {professors.map((p) => (
            <Card key={p.id} href={`/professors/${p.id}`}>
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-zinc-500">{p.teachingStyle.format}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Энэ хичээлийн ур чадвартай оюутнууд">
        {mentors.length === 0 ? (
          <p className="text-sm text-zinc-500">Одоогоор бүртгэлтэй оюутан алга.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {mentors.map((m) => (
              <Card key={m.id} href={`/mentors/${m.id}`}>
                <p className="font-medium">{m.name}</p>
                <p className="text-sm text-zinc-500">{m.program}</p>
              </Card>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
