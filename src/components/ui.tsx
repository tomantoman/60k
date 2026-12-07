import Link from "next/link";
import type { ReactNode } from "react";
import type { Course, Support } from "@/lib/types";

export const NAV_ITEMS = [
  { href: "/courses", label: "Хичээлүүд", blurb: "Хичээл бүрийн агуулга, шаардлагатай програм (Mac/Linux дэмжлэг)." },
  { href: "/mentors", label: "Менторууд", blurb: "Хичээлийг өндөр дүнтэй үзсэн, чамд туслах оюутнууд." },
  { href: "/professors", label: "Багш нар", blurb: "Заах арга барил, зөвлөгөө, холбоо барих мэдээлэл." },
  { href: "/internships", label: "Дадлага", blurb: "Ур чадварт тань тохирсон дадлагын боломжууд.", soon: true },
  { href: "/projects", label: "Төслийн сан", blurb: "Хичээлийн төслийг бодитоор хэрэгжүүлэх, багш нар үнэлгээ өгөх.", soon: true },
];

export const SEMESTER_LABEL: Record<Course["semester"], string> = {
  Fall: "Намар",
  Spring: "Хавар",
  Both: "Намар, хавар",
};

export function Nav() {
  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
        <Link href="/" className="mr-auto text-lg font-semibold">
          UniHub
        </Link>
        {NAV_ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400">
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-zinc-600 dark:text-zinc-400">{subtitle}</p>}
    </div>
  );
}

export function Card({ href, children }: { href?: string; children: ReactNode }) {
  const cls =
    "block rounded-xl border border-black/10 p-5 dark:border-white/15" +
    (href ? " transition-colors hover:bg-black/[.03] dark:hover:bg-white/[.05]" : "");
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
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full bg-black/[.06] px-2.5 py-0.5 text-xs dark:bg-white/[.1]">{children}</span>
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
      <div className="rounded-xl border border-dashed border-black/20 p-6 dark:border-white/25">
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
