import type { Metadata } from "next";
import { ListContainer, ListRow, PageHeader, Tag } from "@/components/ui";
import { getProfessors } from "@/lib/queries";

export const metadata: Metadata = { title: "Багш нарын мэдээлэл" };

// Rules: this section only describes how professors teach. Do not add ratings or reviews.
export default async function ProfessorsPage() {
  const professors = await getProfessors();
  return (
    <>
      <PageHeader
        title="Багш нарын мэдээлэл"
        subtitle={`Мэдээллийн системийн менежментийн тэнхимийн ${professors.length} багш (InfoSys).`}
      />
      <ListContainer>
        {professors.map((p) => (
          <ListRow key={p.id} href={`/professors/${p.id}`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-ufe-blue dark:text-white">{p.name}</h2>
                <Tag>{p.title}</Tag>
              </div>
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{p.teachingStyle.format}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs text-zinc-500">
              <span>{p.email}</span>
              {p.office && <span className="rounded bg-black/[.05] px-2 py-0.5 font-mono dark:bg-white/[.1]">Өрөө: {p.office}</span>}
            </div>
          </ListRow>
        ))}
      </ListContainer>
    </>
  );
}
