import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader, Section, Tag } from "@/components/ui";
import { getCoursesByIds, getMentor, getMentors } from "@/lib/queries";

export async function generateStaticParams() {
  const mentors = await getMentors();
  return mentors.map((m) => ({ mentorId: m.id }));
}

export default async function MentorPage({ params }: PageProps<"/mentors/[mentorId]">) {
  const { mentorId } = await params;
  const mentor = await getMentor(mentorId);
  if (!mentor) notFound();

  const courses = await getCoursesByIds([
    ...mentor.mentorsCourseIds,
    ...mentor.grades.map((g) => g.courseId),
  ]);
  const course = (id: string) => courses.find((c) => c.id === id);

  return (
    <>
      <p className="mb-2 text-sm text-zinc-500">
        <Link href="/mentors">← Менторууд</Link>
      </p>
      <PageHeader title={mentor.name} subtitle={`${mentor.program} · ${mentor.year}-р курс`} />
      <p>{mentor.bio}</p>
      <div className="mt-4 space-y-1 text-sm">
        <p><span className="text-zinc-500">Холбоо барих:</span> {mentor.contact}</p>
        <p><span className="text-zinc-500">Боломжтой цаг:</span> {mentor.availability}</p>
      </div>
      {/* TODO: "Request mentoring" button and booking flow */}

      <Section title="Менторлодог хичээлүүд">
        <div className="flex flex-wrap gap-2">
          {mentor.mentorsCourseIds.map((id) => (
            <Link key={id} href={`/courses/${id}`}>
              <Tag>{course(id)?.code ?? id}: {course(id)?.name}</Tag>
            </Link>
          ))}
        </div>
      </Section>

      {/* Grades and skills are kept apart on purpose (see src/lib/types.ts). */}
      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Дүн">
          <Card>
            <p className="mb-3 text-xs text-zinc-500">Хичээлийн албан ёсны дүн. TODO: их сургуулийн бүртгэлтэй тулгах.</p>
            <table className="w-full text-left text-sm">
              <tbody>
                {mentor.grades.map((g) => (
                  <tr key={g.courseId + g.semester} className="border-b border-black/5 last:border-0 dark:border-white/10">
                    <td className="py-1.5">{course(g.courseId)?.code ?? g.courseId}</td>
                    <td className="py-1.5 text-zinc-500">{g.semester}</td>
                    <td className="py-1.5 font-semibold">{g.grade}</td>
                    <td className="py-1.5 text-xs">{g.verified ? "✓ баталгаажсан" : "баталгаажаагүй"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Section>

        <Section title="Ур чадвар">
          <Card>
            <p className="mb-3 text-xs text-zinc-500">Практик ур чадвар. TODO: үнэлгээний системтэй холбох.</p>
            <ul className="space-y-2 text-sm">
              {mentor.skills.map((s) => (
                <li key={s.name}>
                  <div className="flex justify-between">
                    <span>{s.name}</span>
                    <span className="text-zinc-500">{s.level}/5</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-black/10 dark:bg-white/15">
                    <div className="h-1.5 rounded-full bg-foreground" style={{ width: `${s.level * 20}%` }} />
                  </div>
                  {s.evaluatedBy && <p className="mt-0.5 text-xs text-zinc-500">{s.evaluatedBy}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      </div>
    </>
  );
}
