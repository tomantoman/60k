"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SessionUser, UserRole } from "@/lib/db";
import { Icon } from "./icon";
import { NAV_ITEMS } from "./nav-items";
import { notify } from "./portal-feedback";
import { Avatar } from "@/components/avatar";
import { AccountRewards } from "@/components/account-rewards";

const ROLE_LABEL: Record<UserRole, string> = { student: "Оюутан", buddy: "Buddy", professor: "Багш", admin: "Админ" };
const ADMIN_LINKS = [
  { href: "/admin/buddies", label: "Buddy профайл" },
  { href: "/admin/content", label: "Агуулга" },
  { href: "/admin/tickets", label: "Санал, гомдол" },
];

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="portal-brand" onClick={onClick} aria-label="ISM Portal">
      <span className="portal-brand-mark">UFE</span>
      <span className="portal-brand-label">ISM Portal<small>Мэдээллийн систем</small></span>
    </Link>
  );
}

function Navigation({ user, onNavigate }: { user: SessionUser | null; onNavigate?: () => void }) {
  const path = usePathname();
  const sectionId = useId();
  const [adminOpen, setAdminOpen] = useState<boolean>();
  const expanded = adminOpen ?? path.startsWith("/admin/");
  const items = [{ href: "/", label: "Нүүр", icon: "home" as const },
    ...NAV_ITEMS.filter((item) => item.roles.includes(user?.role ?? "guest"))];
  return <nav aria-label="Үндсэн цэс" className="portal-nav">
    <ul>
      {items.map(({ href, label, icon }) => {
        const admin = href === "/admin";
        const current = path === href || (href !== "/" && !admin && path.startsWith(href + "/"));
        return <li key={href}>
          <div className="portal-nav-row">
            <Link href={href} onClick={onNavigate} className="portal-nav-link" data-label={label} title={label}
              aria-label={label} aria-current={current ? "page" : undefined}>
              <Icon name={icon} /><span>{label}</span>
            </Link>
            {admin && <button type="button" className="icon-button portal-submenu-button" aria-label="Админы дэд цэс"
              aria-expanded={expanded} aria-controls={sectionId} onClick={() => setAdminOpen(!expanded)}><Icon name="chevron" className="portal-chevron size-4" /></button>}
          </div>
          {admin && <div id={sectionId} className="portal-expand portal-subnav" data-open={expanded} inert={!expanded}>
            <ul>{ADMIN_LINKS.map((item) => <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>
            </li>)}</ul>
          </div>}
        </li>;
      })}
    </ul>
    <a className="portal-nav-link portal-mobile-infosys" href="https://infosys.ufe.edu.mn/" target="_blank" rel="noreferrer"><Icon name="external" /><span>InfoSys</span></a>
  </nav>;
}

export function Sidebar({ user }: { user: SessionUser | null }) {
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 931px)");
    function resize() {
      if (media.matches) drawer.current?.close();
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  return <div className="portal-sidebar" data-collapsed={collapsed}>
    <aside className="portal-menu" aria-label="Хажуугийн цэс">
      <div className="portal-desktop-brand">
        <Brand />
        <button className="icon-button portal-collapse" type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Цэс дэлгэх" : "Цэс хураах"} aria-expanded={!collapsed}>
          <Icon name="sidebar" />
        </button>
      </div>
      <Navigation user={user} />
    </aside>
    <div className="portal-mobile-bar">
      <button className="icon-button" type="button" aria-label="Цэс нээх" aria-controls="portal-drawer" aria-expanded={mobileOpen}
        onClick={() => { drawer.current?.showModal(); setMobileOpen(true); }}><Icon name="menu" /></button>
      <Brand />
      <div className="portal-mobile-account"><AccountMenu user={user} /></div>
    </div>
    <dialog id="portal-drawer" className="portal-drawer" ref={drawer} aria-label="Үндсэн цэс" onClose={() => setMobileOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
      <div className="portal-drawer-content">
        <div className="flex items-center justify-between gap-2"><Brand onClick={() => drawer.current?.close()} />
          <button className="icon-button" type="button" aria-label="Цэс хаах" onClick={() => drawer.current?.close()}><Icon name="close" /></button>
        </div>
        <Navigation user={user} onNavigate={() => drawer.current?.close()} />
      </div>
    </dialog>
  </div>;
}

export function AccountMenu({ user }: { user: SessionUser | null }) {
  const router = useRouter();
  const id = useId();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth", { method: "DELETE" });
      if (!response.ok) throw new Error();
      document.getElementById(id)?.hidePopover();
      router.replace("/");
      router.refresh();
    } catch { notify("Гарахад алдаа гарлаа.", "error"); }
    finally { setBusy(false); }
  }
  if (!user) return <Link href="/login" className="portal-small-button"><Icon name="lock" className="size-4" />Нэвтрэх</Link>;
  return <>
    <button type="button" className="portal-account-trigger" aria-label="Хэрэглэгчийн цэс" popoverTarget={id}>
      <Avatar name={user.name} size="sm" />
      <span className="portal-account-name">{user.name}</span>
      <Icon name="chevron" className="portal-chevron size-4" />
    </button>
    <div id={id} popover="auto" className="portal-account-popup" aria-label="Хэрэглэгчийн цэс">
      <strong>{user.name}</strong><small>{ROLE_LABEL[user.role]}</small>
      <AccountRewards name={user.name} />
      <button className="portal-small-button mt-3" type="button" onClick={logout} disabled={busy}><Icon name="exit" className="size-4" />{busy ? "Түр хүлээнэ үү…" : "Гарах"}</button>
    </div>
  </>;
}
