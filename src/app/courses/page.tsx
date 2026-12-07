import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseCatalog } from "@/components/course-catalog";
import { PageHeader } from "@/components/ui";
import { getCourses } from "@/lib/queries";

export const metadata: Metadata = { title: "Хичээлүүд" };

export default function CoursesPage() {
  return (
    <>
      <PageHeader title="Хичээлүүд" />
      <Suspense fallback={<p role="status">Ачааллаж байна…</p>}><Courses /></Suspense>
    </>
  );
}

async function Courses() {
  return <CourseCatalog courses={await getCourses()} />;
}
