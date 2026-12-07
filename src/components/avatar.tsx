"use client";

// Generated avatar: initials on a colour derived from the name, plus earned rewards:
// a hat for a high Buddy rating and a coloured ring for Buddy matches (see src/lib/flair-types.ts).
import { HATS, RINGS } from "@/lib/flair-types";
import { useFlair } from "./flair-provider";

const PALETTE = ["#17684e", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0891b2", "#4d7c0f", "#b45309", "#be123c", "#4f46e5"];
const SIZE = {
  xs: { box: "size-6 text-[10px]", hat: "text-[11px] -top-2.5", ring: 2 },
  sm: { box: "size-8 text-xs", hat: "text-sm -top-3", ring: 2 },
  md: { box: "size-10 text-sm", hat: "text-base -top-3.5", ring: 2.5 },
  lg: { box: "size-13 text-lg", hat: "text-xl -top-4", ring: 3 },
} as const;

export function initials(name: string) {
  // "Б.Тэмүүжин" -> "БТ", "Э.Номин-Эрдэнэ" -> "ЭН", "ISM тэнхим" -> "IТ"
  const parts = name.replace(/[[\]()]/g, "").trim().split(/[\s.]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

export function avatarColor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function Avatar({ name, size = "sm", className = "" }: { name: string; size?: keyof typeof SIZE; className?: string }) {
  const flair = useFlair(name);
  const hat = HATS.find((h) => h.id === flair?.hat);
  const ring = RINGS.find((r) => r.id === flair?.ring);
  const s = SIZE[size];
  const title = [hat?.label, ring?.label, ...(flair?.badges ?? []).map((b) => `${b.emoji} ${b.label}`)].filter(Boolean).join("\n");

  return (
    <span className={`relative inline-grid shrink-0 ${className}`} title={title || undefined}>
      <span aria-hidden="true"
        style={{ background: avatarColor(name), boxShadow: ring ? `0 0 0 ${s.ring}px var(--background), 0 0 0 ${s.ring * 2}px ${ring.color}` : undefined }}
        className={`inline-grid place-items-center rounded-full font-bold tracking-tight text-white select-none ${s.box}`}>
        {initials(name)}
      </span>
      {hat && <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -rotate-12 leading-none drop-shadow-sm ${s.hat}`}>{hat.emoji}</span>}
      {title && <span className="sr-only">{title}</span>}
    </span>
  );
}

/** Small row of earned badges, e.g. next to a name. */
export function FlairBadges({ name }: { name: string }) {
  const flair = useFlair(name);
  if (!flair?.badges.length) return null;
  return <span className="inline-flex gap-0.5">{flair.badges.map((b) => <span key={b.label} title={b.label} aria-label={b.label}>{b.emoji}</span>)}</span>;
}
