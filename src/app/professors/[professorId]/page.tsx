import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, PageHeader, Section, Tag, TeacherInfoNote } from "@/components/ui";
import { getCourses, getProfessor, getProfessors } from "@/lib/queries";
import { Avatar } from "@/components/avatar";

export async function generateStaticParams() {
  const professors = await getProfessors();
  return professors.map((p) => ({ professorId: p.id }));
}

// Rules: descriptive information only. No ratings, scores or reviews.
export default function ProfessorPage({ params }: PageProps<"/professors/[professorId]">) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-(--muted)">Ачааллаж байна…</p>}>
      <ProfessorDetails params={params} />
    </Suspense>
  );
}

async function ProfessorDetails({ params }: Pick<PageProps<"/professors/[professorId]">, "params">) {
  const { professorId } = await params;
  const prof = await getProfessor(professorId);
  if (!prof) notFound();
  const courses = (await getCourses()).filter((course) => course.professorIds.includes(professorId));

  return (
    <>
      <p className="mb-2 text-sm text-zinc-500">
        <Link href="/professors">← Багш нар</Link>
      </p>
      <div className="flex items-start gap-4">
        <Avatar name={prof.name} size="lg" />
        <div className="min-w-0 flex-1"><PageHeader title={prof.name} subtitle={`${prof.title} · ${prof.department}`} /></div>
      </div>
      <TeacherInfoNote />

      <Section title="Холбоо барих">
        <Card>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-zinc-500">Имэйл</dt>
            <dd><a href={`mailto:${prof.email}`} className="underline">{prof.email}</a></dd>
            {prof.office && (<><dt className="text-zinc-500">Өрөө</dt><dd>{prof.office}</dd></>)}
            {prof.officeHours && (<><dt className="text-zinc-500">Уулзах цаг</dt><dd>{prof.officeHours}</dd></>)}
          </dl>
        </Card>
      </Section>

      <Section title="Заах арга барил">
        <Card>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-zinc-500">Хичээлийн хэлбэр</dt><dd>{prof.teachingStyle.format}</dd></div>
            <div><dt className="text-zinc-500">Үнэлгээ</dt><dd>{prof.teachingStyle.assessment}</dd></div>
            <div><dt className="text-zinc-500">Хичээл дээр</dt><dd>{prof.teachingStyle.description}</dd></div>
          </dl>
        </Card>
      </Section>

      <Section title="Оюутнуудад өгөх зөвлөгөө">
        <ul className="list-disc space-y-1 pl-5">
          {prof.advice.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Section>

      <Section title="Заадаг хичээлүүд">
        <div className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <Link key={c.id} href={`/courses/${c.id}`}>
              <Tag>{c.code}: {c.name}</Tag>
            </Link>
          ))}
        </div>
      </Section>
    </>
  );
}
