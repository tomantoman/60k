"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionUser, UserRole } from "@/lib/db";
import { Icon } from "./icon";
import { NAV_ITEMS } from "./nav-items";

const ROLE_LABEL: Record<UserRole, string> = {
  student: "Оюутан",
  buddy: "Buddy",
  professor: "Багш",
  admin: "Админ",
};

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="portal-brand" onClick={onClick}>
      <span className="portal-brand-mark">UFE</span>
      <span>ISM Portal<small>Мэдээллийн систем</small></span>
    </Link>
  );
}

export function Sidebar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const close = () => setOpen(false);
  const items = [
    { href: "/", label: "Нүүр", icon: "home" as const },
    ...NAV_ITEMS.filter((item) => item.roles.includes(user?.role ?? "guest")),
  ];

  async function handleLogout() {
    setLogoutError(false);
    try {
      const response = await fetch("/api/auth", { method: "DELETE" });
      if (!response.ok) {
        setLogoutError(true);
        return;
      }
      close();
      router.replace("/");
      router.refresh();
    } catch {
      setLogoutError(true);
    }
  }

  return (
    <div className="portal-sidebar">
      <div className="portal-mobile-bar">
        <Brand onClick={close} />
        <button className="icon-button" type="button" onClick={() => setOpen(!open)}
          aria-label={open ? "Цэс хаах" : "Цэс нээх"} aria-expanded={open} aria-controls="portal-menu">
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
      <aside id="portal-menu" className="portal-menu" data-open={open}>
        <div className="portal-desktop-brand"><Brand /></div>
        <nav aria-label="Үндсэн цэс" className="portal-nav">
          <ul>
            {items.map(({ href, label, icon }) => {
              const current = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
              return (
                <li key={href}>
                  <Link href={href} onClick={close} className="portal-nav-link" aria-current={current ? "page" : undefined}>
                    <Icon name={icon} />{label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <a className="portal-nav-link portal-mobile-infosys" href="https://infosys.ufe.edu.mn/" target="_blank" rel="noreferrer">
            <Icon name="external" />InfoSys
          </a>
        </nav>
        <div className="portal-sidebar-footer">
          {user ? (
            <>
              <div className="portal-user">
                <span className="portal-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span>
                <div className="portal-user-name"><strong>{user.name}</strong><span>{ROLE_LABEL[user.role]}</span></div>
                <button type="button" className="icon-button" aria-label="Гарах" title="Гарах" onClick={handleLogout}>
                  <Icon name="exit" />
                </button>
              </div>
              {logoutError && <p className="portal-logout-error" role="alert">Гарахад алдаа гарлаа.</p>}
            </>
          ) : (
            <Link href="/login" className="portal-nav-link portal-login-link" onClick={close} aria-current={pathname === "/login" ? "page" : undefined}>
              <Icon name="lock" />Нэвтрэх
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
