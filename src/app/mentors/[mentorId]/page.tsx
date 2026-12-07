import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RequestButton } from "@/components/request-modal";
import { Stars } from "@/components/stars";
import { Card, PageHeader, Section, Tag } from "@/components/ui";
import { getBuddyRatings } from "@/lib/db";
import { getCoursesByIds, getMentor, getMentors } from "@/lib/queries";
import type { Course } from "@/lib/types";

export async function generateStaticParams() {
  const mentors = await getMentors();
  return mentors.map((m) => ({ mentorId: m.id }));
}

export default function MentorPage({ params }: PageProps<"/mentors/[mentorId]">) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-(--muted)">Ачааллаж байна…</p>}>
      <MentorDetails params={params} />
    </Suspense>
  );
}

async function MentorDetails({ params }: Pick<PageProps<"/mentors/[mentorId]">, "params">) {
  const { mentorId } = await params;
  const [mentor, ratings] = await Promise.all([getMentor(mentorId), getBuddyRatings()]);
  if (!mentor) notFound();

  const courses = await getCoursesByIds([
    ...mentor.mentorsCourseIds,
    ...mentor.grades.map((g) => g.courseId),
  ]);
  const course = (id: string) => courses.find((c) => c.id === id);
  const mentoredCourses = mentor.mentorsCourseIds
    .map((id) => course(id))
    .filter((c): c is Course => Boolean(c));
  const ratingInfo = ratings[mentor.id];

  return (
    <>
      <p className="mb-2 text-sm text-zinc-500">
        <Link href="/mentors" className="hover:underline">← Buddy</Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1">
          <PageHeader
            title={mentor.name}
            subtitle={`${mentor.program} · ${mentor.year}-р курс`}
          />
          {ratingInfo && <div className="-mt-5 mb-6"><Stars value={ratingInfo.avg} count={ratingInfo.count} size="lg" /></div>}
        </div>
        <RequestButton
          mentorId={mentor.id}
          mentorName={mentor.name}
          courses={mentoredCourses.map((c) => ({ code: c.code, name: c.name }))}
        />
      </div>

      <p className="text-sm text-zinc-700 dark:text-zinc-300">{mentor.bio}</p>
      <div className="mt-4 space-y-1 text-sm">
        <p><span className="text-zinc-500">Холбоо барих:</span> {mentor.contact}</p>
        <p><span className="text-zinc-500">Боломжтой цаг:</span> {mentor.availability}</p>
      </div>

      <Section title="Тусалж чадах хичээлүүд">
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
            <p className="mb-3 text-xs text-zinc-500">Хичээлийн албан ёсны дүн.</p>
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
            <p className="mb-3 text-xs text-zinc-500">Практик ур чадварын үнэлгээ.</p>
            <ul className="space-y-2 text-sm">
              {mentor.skills.map((s) => (
                <li key={s.name}>
                  <div className="flex justify-between">
                    <span>{s.name}</span>
                    <span className="font-mono text-zinc-500">{s.level}/5</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-black/10 dark:bg-white/15">
                    <div className="h-1.5 rounded-full bg-ufe-blue dark:bg-ufe-yellow" style={{ width: `${s.level * 20}%` }} />
                  </div>
                  {s.evaluatedBy && <p className="mt-0.5 text-xs text-zinc-500">{s.evaluatedBy}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      </div>

      {ratingInfo && ratingInfo.feedbacks.length > 0 && (
        <Section title="Оюутнуудын сэтгэгдэл">
          <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-surface dark:divide-white/10 dark:border-white/15">
            {ratingInfo.feedbacks.map((fb, idx) => (
              <div key={idx} className="p-4 text-sm">
                <Stars value={fb.rating} size="sm" showValue={false} />
                <p className="mt-1 text-zinc-700 dark:text-zinc-300">{fb.comment}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
