import type { Metadata } from "next";
import { Card, PageHeader, Tag } from "@/components/ui";
import { getCourses, getMentors } from "@/lib/queries";

export const metadata: Metadata = { title: "Менторууд" };

export default async function MentorsPage() {
  const [mentors, courses] = await Promise.all([getMentors(), getCourses()]);
  const courseCode = (id: string) => courses.find((c) => c.id === id)?.code ?? id;

  // TODO: filter by course, "become a mentor" application flow
  return (
    <>
      <PageHeader
        title="Менторууд"
        subtitle="Хичээлийг өндөр дүнтэй үзсэн магистр болон ахлах курсийн оюутнууд чамд тусална."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {mentors.map((m) => (
          <Card key={m.id} href={`/mentors/${m.id}`}>
            <h2 className="text-lg font-semibold">{m.name}</h2>
            <p className="text-sm text-zinc-500">
              {m.program} · {m.year}-р курс
            </p>
            <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{m.bio}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {m.mentorsCourseIds.map((id) => (
                <Tag key={id}>{courseCode(id)}</Tag>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
