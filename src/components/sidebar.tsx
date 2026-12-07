"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_ITEMS } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-ufe-blue-deep bg-ufe-blue px-4 py-3 text-white lg:hidden">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-ufe-yellow text-xs font-bold text-ufe-blue-deep">
            UFE
          </span>
          <span>UFE · ISM</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded border border-white/25 px-2.5 py-1 text-xs font-medium hover:bg-white/10"
          aria-label="Цэс нээх"
        >
          {open ? "Хаах" : "Цэс"}
        </button>
      </div>

      {/* Left InfoSys-style sidebar */}
      <aside
        className={`${
          open ? "block" : "hidden"
        } w-full shrink-0 border-b border-ufe-blue-deep bg-ufe-blue text-white lg:block lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r`}
      >
        <div className="hidden border-b border-white/15 px-5 py-5 lg:block">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-ufe-yellow text-sm font-extrabold text-ufe-blue-deep shadow-sm">
              UFE
            </span>
            <div>
              <div className="text-base font-bold leading-tight tracking-tight">UFE · ISM</div>
              <div className="text-[11px] text-blue-200">Мэдээллийн системийн тэнхим</div>
            </div>
          </Link>
        </div>

        <nav className="px-2.5 py-3">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/80">
            Үндсэн цэс
          </p>
          <ul className="space-y-1">
            <li>
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "border-l-4 border-ufe-yellow bg-ufe-blue-deep text-white"
                        : "text-blue-100 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.soon && (
                      <span className="rounded bg-ufe-yellow/20 px-1.5 py-0.5 text-[10px] font-semibold text-ufe-yellow">
                        Удахгүй
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto border-t border-white/15 px-5 py-4 text-xs text-blue-200">
          <div>СЭЗИС · ISMD</div>
          <a
            href="https://infosys.ufe.edu.mn/"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-ufe-yellow hover:underline"
          >
            InfoSys руу орох →
          </a>
        </div>
      </aside>
    </>
  );
}
