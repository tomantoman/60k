import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { PageHeader, Tag, TeacherInfoNote } from "@/components/ui";
import { getProfessors } from "@/lib/queries";
import { Avatar } from "@/components/avatar";

export const metadata: Metadata = { title: "Багш нарын мэдээлэл" };

export default async function ProfessorsPage() {
  const professors = await getProfessors();
  return (
    <>
      <PageHeader title="Багш нар" subtitle="Мэдээллийн системийн менежментийн тэнхим" />
      <TeacherInfoNote />
      <div className="portal-card-grid">
        {professors.map((professor) => (
          <Link key={professor.id} href={`/professors/${professor.id}`} className="portal-panel portal-tile">
            <div className="flex items-center gap-3">
              <Avatar name={professor.name} size="md" />
              <h2 className="min-w-0 flex-1 font-bold">{professor.name}</h2>
              <Icon name="arrow" className="size-4 shrink-0" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Tag>{professor.title}</Tag>
              {professor.office && <Tag>Өрөө {professor.office}</Tag>}
            </div>
            <p className="mt-3 flex items-center gap-1.5 break-all text-xs text-(--muted)"><Icon name="mail" className="size-4 shrink-0" />{professor.email}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
