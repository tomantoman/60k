import type { Metadata } from "next";
import { Card, PageHeader, Tag } from "@/components/ui";
import { getCourses } from "@/lib/queries";
import type { Course, Support } from "@/lib/types";

export const metadata: Metadata = { title: "Хичээлүүд" };

/** The worst support level across all of a course's software, per OS. */
function worst(course: Course, os: "mac" | "linux"): Support {
  const levels = course.software.map((s) => s[os]);
  if (levels.includes("none")) return "none";
  if (levels.includes("partial")) return "partial";
  return "native";
}

const OS_TAG: Record<Support, string> = { native: "✓", partial: "~", none: "✗" };

export default async function CoursesPage() {
  const courses = await getCourses();
  // TODO: search and filters (department, OS compatibility)
  return (
    <>
      <PageHeader title="Хичээлүүд" subtitle="Хичээл бүр юу заадаг, ямар програм хэрэгтэй вэ." />
      <div className="grid gap-4 sm:grid-cols-2">
        {courses.map((c) => (
          <Card key={c.id} href={`/courses/${c.id}`}>
            <p className="text-xs text-zinc-500">
              {c.code} · {c.department}
            </p>
            <h2 className="text-lg font-semibold">{c.name}</h2>
            <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{c.description}</p>
            <div className="mt-3 flex gap-2">
              <Tag>Mac {OS_TAG[worst(c, "mac")]}</Tag>
              <Tag>Linux {OS_TAG[worst(c, "linux")]}</Tag>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
