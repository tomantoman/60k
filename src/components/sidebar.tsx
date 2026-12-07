"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser, UserRole } from "@/lib/db";
import { NAV_ITEMS } from "./nav-items";

const ROLE_LABEL: Record<UserRole, string> = {
  student: "Оюутан",
  buddy: "Buddy",
  professor: "Багш",
  admin: "Админ",
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d: { user: SessionUser | null }) => setUser(d.user))
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    setUser(null);
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-ufe-blue-deep bg-ufe-blue px-4 py-3 text-white lg:hidden">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="inline-flex h-7 items-center justify-center rounded border border-white/30 bg-white/10 px-2 text-xs font-bold text-white">
            UFE
          </span>
          <span>ISM Portal</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded border border-white/25 px-3 py-1 text-xs font-medium hover:bg-white/10"
          aria-label="Цэс нээх"
        >
          {open ? "Хаах" : "Цэс"}
        </button>
      </div>

      {/* Left InfoSys-style sidebar */}
      <aside
        className={`${
          open ? "flex" : "hidden"
        } w-full shrink-0 flex-col border-b border-ufe-blue-deep bg-ufe-blue text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:border-b-0 lg:border-r`}
      >
        <div className="hidden border-b border-white/15 px-6 py-5 lg:block">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-11 items-center justify-center rounded-md border border-white/30 bg-white/10 text-sm font-bold tracking-wide text-white">
              UFE
            </span>
            <div>
              <div className="text-base font-bold leading-tight tracking-tight text-white">ISM Portal</div>
              <div className="text-xs text-blue-200">Мэдээллийн систем</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/75">
            Цэс
          </p>
          <ul className="space-y-1">
            <li>
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive("/")
                    ? "border-l-4 border-ufe-yellow bg-ufe-blue-deep text-white"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>Нүүр</span>
              </Link>
            </li>
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "border-l-4 border-ufe-yellow bg-ufe-blue-deep text-white"
                        : "text-blue-100 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
            {user?.role === "admin" && (
              <li>
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive("/admin")
                      ? "border-l-4 border-ufe-yellow bg-ufe-blue-deep text-white"
                      : "text-blue-100 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>Админ самбар</span>
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="border-t border-white/15 p-4">
          {user ? (
            <div className="space-y-2 rounded-md bg-ufe-blue-deep/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-white">{user.name}</span>
                <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-100">
                  {ROLE_LABEL[user.role]}
                </span>
              </div>
              <div className="truncate text-[11px] text-blue-200">{user.email}</div>
              <div className="flex items-center gap-2 pt-1">
                <Link
                  href="/requests"
                  onClick={() => setOpen(false)}
                  className="rounded bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25"
                >
                  Хүсэлтүүд
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-auto text-xs text-blue-200 hover:text-white"
                >
                  Гарах
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="block w-full rounded-md bg-white/15 px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-white/25"
            >
              Нэвтрэх / Бүртгүүлэх
            </Link>
          )}
          <a
            href="https://infosys.ufe.edu.mn/"
            target="_blank"
            rel="noreferrer"
            className="mt-3 block text-center text-xs text-blue-200 hover:text-white hover:underline"
          >
            InfoSys руу орох →
          </a>
        </div>
      </aside>
    </>
  );
}
