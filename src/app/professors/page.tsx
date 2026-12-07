import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { getProfessors } from "@/lib/queries";

export const metadata: Metadata = { title: "Багш нар" };

// Rules: this section only describes how professors teach. Do not add ratings or reviews.
export default async function ProfessorsPage() {
  const professors = await getProfessors();
  return (
    <>
      <PageHeader title="Багш нар" subtitle="Багш бүр хэрхэн заадаг, хичээлд нь зориулсан зөвлөгөө, холбоо барих мэдээлэл." />
      <div className="grid gap-4 sm:grid-cols-2">
        {professors.map((p) => (
          <Card key={p.id} href={`/professors/${p.id}`}>
            <h2 className="text-lg font-semibold">{p.name}</h2>
            <p className="text-sm text-zinc-500">
              {p.title} · {p.department}
            </p>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{p.teachingStyle.format}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
