import type { Metadata } from "next";
import { ListContainer, ListRow, PageHeader, Tag } from "@/components/ui";
import { getCourses, getMentors } from "@/lib/queries";

export const metadata: Metadata = { title: "Менторууд" };

export default async function MentorsPage() {
  const [mentors, courses] = await Promise.all([getMentors(), getCourses()]);
  const courseCode = (id: string) => courses.find((c) => c.id === id)?.code ?? id;

  return (
    <>
      <PageHeader
        title="Менторууд"
        subtitle="ISMD-ийн хичээлийг өндөр дүнтэй үзсэн ахлах курсийн оюутнууд чамд тусална."
      />
      <ListContainer>
        {mentors.map((m) => (
          <ListRow key={m.id} href={`/mentors/${m.id}`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-ufe-blue dark:text-white">{m.name}</h2>
                <span className="text-xs text-zinc-500">
                  {m.program} · {m.year}-р курс
                </span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{m.bio}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-1.5">
              {m.mentorsCourseIds.map((id) => (
                <Tag key={id}>{courseCode(id)}</Tag>
              ))}
            </div>
          </ListRow>
        ))}
      </ListContainer>
    </>
  );
}
