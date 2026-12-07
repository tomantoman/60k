import type { UserRole } from "@/lib/db";
import type { IconName } from "./icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  roles: ("guest" | UserRole)[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/news", label: "Мэдээлэл", icon: "news", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/courses", label: "Хичээлүүд", icon: "book", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/professors", label: "Багш нар", icon: "faculty", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/mentors", label: "Зөвлөх Buddy", icon: "faculty", roles: ["student", "admin"] },
  { href: "/requests", label: "Хүсэлтүүд", icon: "inbox", roles: ["student", "buddy", "admin"] },
  { href: "/match", label: "Buddy", icon: "people", roles: ["student", "buddy"] },
  { href: "/leaderboard", label: "Тэргүүлэгчид", icon: "trophy", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/forum", label: "Форум", icon: "chat", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/internships", label: "Дадлага", icon: "briefcase", roles: ["buddy", "admin"] },
  { href: "/projects", label: "Төслийн сан", icon: "folders", roles: ["professor", "student", "admin"] },
  { href: "/admin", label: "Админ самбар", icon: "shield", roles: ["admin"] },
  { href: "/feedback", label: "Санал, гомдол", icon: "mail", roles: ["guest", "student", "buddy", "professor", "admin"] },
];
