import type { Metadata } from "next";
import { CourseCatalog } from "@/components/course-catalog";
import { PageHeader } from "@/components/ui";
import { getCourses } from "@/lib/queries";

export const metadata: Metadata = { title: "Хичээлүүд" };

export default async function CoursesPage() {
  const courses = await getCourses();
  return (
    <>
      <PageHeader title="Хичээлүүд" />
      <CourseCatalog courses={courses} />
    </>
  );
}
