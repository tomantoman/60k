import type { UserRole } from "@/lib/db";
import type { IconName } from "./icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  roles: ("guest" | UserRole)[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/courses", label: "Хичээлүүд", icon: "book", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/professors", label: "Багш нар", icon: "faculty", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/mentors", label: "Buddy", icon: "people", roles: ["student", "admin"] },
  { href: "/requests", label: "Хүсэлтүүд", icon: "inbox", roles: ["student", "buddy", "admin"] },
  { href: "/match", label: "Хамт суралцах", icon: "people", roles: ["student", "admin"] },
  { href: "/chat", label: "Чат & бүлэг", icon: "chat", roles: ["student", "buddy", "admin"] },
  { href: "/internships", label: "Дадлага", icon: "briefcase", roles: ["buddy", "admin"] },
  { href: "/projects", label: "Төслийн сан", icon: "folders", roles: ["professor", "student", "admin"] },
  { href: "/admin", label: "Админ самбар", icon: "shield", roles: ["admin"] },
];
