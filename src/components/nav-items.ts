import type { UserRole } from "@/lib/db";

export interface NavItem {
  href: string;
  label: string;
  roles: ("guest" | UserRole)[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/courses", label: "Хичээлүүд", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/professors", label: "Багш нарын мэдээлэл", roles: ["guest", "student", "buddy", "professor", "admin"] },
  { href: "/mentors", label: "Buddy", roles: ["student", "admin"] },
  { href: "/requests", label: "Хүсэлтүүд", roles: ["student", "buddy", "admin"] },
  { href: "/match", label: "Хамт суралцах", roles: ["student", "admin"] },
  { href: "/chat", label: "Чат & Бүлэг", roles: ["student", "buddy", "admin"] },
  { href: "/internships", label: "Дадлага", roles: ["buddy", "admin"] },
  { href: "/projects", label: "Төслийн сан", roles: ["professor", "student", "admin"] },
  { href: "/admin", label: "Админ самбар", roles: ["admin"] },
];
