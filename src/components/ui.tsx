import Link from "next/link";
import type { ReactNode } from "react";
import type { Course, Support } from "@/lib/types";
export { NAV_ITEMS } from "./nav-items";

export const SEMESTER_LABEL: Record<Course["semester"], string> = {
  Fall: "Намар",
  Spring: "Хавар",
  Both: "Намар, хавар",
};

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 border-b border-ufe-blue/15 pb-4 dark:border-white/15">
      <div className="flex items-center gap-2.5">
        <span className="h-6 w-1.5 rounded-full bg-ufe-yellow" />
        <h1 className="text-2xl font-bold tracking-tight text-ufe-blue dark:text-white">{title}</h1>
      </div>
      {subtitle && <p className="mt-1.5 pl-4 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>}
    </div>
  );
}

export function ListContainer({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-black/10 overflow-hidden rounded-lg border border-black/10 bg-surface shadow-xs dark:divide-white/10 dark:border-white/15">
      {children}
    </div>
  );
}

export function ListRow({ href, children }: { href?: string; children: ReactNode }) {
  const cls =
    "flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between" +
    (href ? " transition-colors hover:bg-ufe-blue/[.04] dark:hover:bg-white/[.05]" : "");
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export function Card({ href, children }: { href?: string; children: ReactNode }) {
  const cls =
    "block rounded-lg border border-black/10 bg-surface p-5 shadow-xs dark:border-white/15" +
    (href ? " transition-colors hover:border-ufe-blue/40 hover:bg-ufe-blue/[.03] dark:hover:bg-white/[.05]" : "");
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-ufe-blue dark:text-ufe-yellow">{title}</h2>
      {children}
    </section>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded bg-ufe-blue/10 px-2 py-0.5 text-xs font-medium text-ufe-blue dark:bg-ufe-yellow/15 dark:text-ufe-yellow">
      {children}
    </span>
  );
}

const SUPPORT_STYLE: Record<Support, { label: string; cls: string }> = {
  native: { label: "✓ Тийм", cls: "text-green-700 dark:text-green-400" },
  partial: { label: "~ Хэсэгчлэн", cls: "text-amber-700 dark:text-amber-400" },
  none: { label: "✗ Үгүй", cls: "text-red-700 dark:text-red-400" },
};

export function SupportCell({ value }: { value: Support }) {
  const s = SUPPORT_STYLE[value];
  return <span className={s.cls}>{s.label}</span>;
}

export function ComingSoon({ title, description, plans }: { title: string; description: string; plans: string[] }) {
  return (
    <>
      <PageHeader title={title} subtitle={description} />
      <div className="rounded-lg border border-dashed border-ufe-blue/30 bg-surface p-6 dark:border-white/25">
        <p className="mb-3 font-medium">🚧 Прототип: хараахан хийгдээгүй. Төлөвлөгөө:</p>
        <ul className="list-disc space-y-1 pl-5 text-zinc-600 dark:text-zinc-400">
          {plans.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
