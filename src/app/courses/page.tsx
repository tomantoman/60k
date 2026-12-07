import type { Metadata } from "next";
import { ListContainer, ListRow, PageHeader, SEMESTER_LABEL, Tag } from "@/components/ui";
import { getCourses } from "@/lib/queries";
import type { Course, Support } from "@/lib/types";

export const metadata: Metadata = { title: "Хичээлүүд" };

/** The worst support level across all of a course's software, per OS. */
function worst(course: Course, os: "windows" | "mac"): Support {
  const levels = course.software.map((s) => s[os]);
  if (levels.includes("none")) return "none";
  if (levels.includes("partial")) return "partial";
  return "native";
}

const OS_TAG: Record<Support, string> = { native: "✓", partial: "~", none: "✗" };

export default async function CoursesPage() {
  const courses = await getCourses();
  return (
    <>
      <PageHeader
        title="Хичээлүүд"
        subtitle={`Нийт ${courses.length} хичээл — Windows болон macOS програм хангамжийн дэмжлэгтэй.`}
      />
      <ListContainer>
        {courses.map((c) => (
          <ListRow key={c.id} href={`/courses/${c.id}`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-ufe-blue dark:text-ufe-yellow">{c.code}</span>
                <h2 className="font-semibold">{c.name}</h2>
              </div>
              <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{c.description}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-500">
                {c.credits} кр · {SEMESTER_LABEL[c.semester]}
              </span>
              <Tag>Windows {OS_TAG[worst(c, "windows")]}</Tag>
              <Tag>Mac {OS_TAG[worst(c, "mac")]}</Tag>
            </div>
          </ListRow>
        ))}
      </ListContainer>
    </>
  );
}
