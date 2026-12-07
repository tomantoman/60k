import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui";

export const metadata: Metadata = { title: "Дадлага" };

// Module 4: placeholder. Requirements may change.
export default function InternshipsPage() {
  return (
    <ComingSoon
      title="Дадлага"
      description="Оюутны ур чадварт тохирсон дадлагын боломжууд."
      plans={[
        "Оюутны ур чадварын профайл (менторын Skill төрлийг дахин ашиглана)",
        "Шаардлагатай ур чадвартай дадлагын зарын жагсаалт",
        "Зарыг оюутны ур чадвартай тааруулах",
        "Компанитай холбох систем одоохондоо байхгүй: зөвхөн прототип",
      ]}
    />
  );
}
