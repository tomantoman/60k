import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui";

export const metadata: Metadata = { title: "Төслийн сан" };

// Module 5: placeholder. Requirements may change.
export default function ProjectsPage() {
  return (
    <ComingSoon
      title="Төслийн сан"
      description="Оюутнууд хичээлээс гадуур бодитоор хэрэгжүүлэхийг хүсэж буй хичээлийн төслүүд."
      plans={[
        "Оюутнууд хичээлтэй холбоотой төслийн санаагаа оруулна",
        "Багш нар төслүүдийг үзэж, үнэлж, шүүмжилнэ",
        "Санаанаас дууссан төсөл хүртэлх явцыг хянана",
      ]}
    />
  );
}
