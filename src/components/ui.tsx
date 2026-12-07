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
    <div className="portal-page-heading portal-enter">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

export function ListContainer({ children }: { children: ReactNode }) {
  return (
    <div className="portal-panel divide-y divide-(--line) overflow-hidden">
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
    "portal-panel portal-tile";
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
    <span className="inline-block rounded-md bg-(--pale-blue) px-2 py-0.5 text-xs font-medium text-foreground">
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

/** Shown on teacher pages: the profiles are illustrative until confirmed with each teacher. */
export function TeacherInfoNote() {
  return (
    <p className="mb-6 rounded-lg border border-dashed border-black/20 px-4 py-2.5 text-xs text-zinc-600 dark:border-white/20 dark:text-zinc-400">
      ℹ️ Багш нарын заах арга барил, зөвлөгөөний мэдээлэл нь жишээ бөгөөд багш нартай тулгаж баталгаажуулна. Үнэлгээ, шүүмж оруулдаггүй.
    </p>
  );
}
