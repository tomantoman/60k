"use client";

import Link from "next/link";
import { useState } from "react";
import type { Course, Support } from "@/lib/types";
import { Icon } from "./icon";
import { SEMESTER_LABEL } from "./ui";

const SUPPORT_LABEL: Record<Support, { symbol: string; label: string }> = {
  native: { symbol: "✓", label: "Дэмжинэ" },
  partial: { symbol: "~", label: "Хэсэгчлэн дэмжинэ" },
  none: { symbol: "×", label: "Дэмжихгүй" },
};

function Compatibility({ course, os, label }: { course: Course; os: "windows" | "mac"; label: string }) {
  const levels = course.software.map((item) => item[os]);
  const status = levels.includes("none") ? "none" : levels.includes("partial") ? "partial" : "native";
  const support = SUPPORT_LABEL[status];
  return <span className="portal-os" data-support={status}>{label} <b aria-hidden="true">{support.symbol}</b><span className="sr-only"> {support.label}</span></span>;
}

export function CourseCatalog({ courses }: { courses: Course[] }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLocaleLowerCase("mn");
  const visible = courses.filter((course) => `${course.code} ${course.name}`.toLocaleLowerCase("mn").includes(search));

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="portal-search mb-0 w-full">
          <span className="sr-only">Хичээл хайх</span><Icon name="search" />
          <input type="search" placeholder="Нэр, кодоор хайх" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <p aria-live="polite" className="text-sm text-(--muted)">{visible.length} хичээл</p>
      </div>
      {visible.length ? (
        <div className="portal-card-grid">
          {visible.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className="portal-panel portal-tile">
              <div className="flex items-center gap-2.5">
                <span className="portal-glyph"><Icon name="book" /></span>
                <span className="font-mono text-xs font-bold text-(--muted)">{course.code}</span>
                <Icon name="arrow" className="ml-auto size-4" />
              </div>
              <h2 className="mt-3 font-bold leading-snug">{course.name}</h2>
              <p className="mt-1 text-xs text-(--muted)">{course.credits} кр · {SEMESTER_LABEL[course.semester]}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Compatibility course={course} os="windows" label="Windows" />
                <Compatibility course={course} os="mac" label="macOS" />
              </div>
            </Link>
          ))}
        </div>
      ) : <p className="portal-panel p-6 text-sm text-(--muted)">Хичээл олдсонгүй.</p>}
    </>
  );
}
