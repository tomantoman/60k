// Star rating visuals for Buddy ratings (never used for professors: see src/lib/types.ts).
const STAR = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95L12 2.6z";

const SIZE = { sm: "size-3.5", md: "size-4", lg: "size-5" } as const;

function StarRow({ className, size }: { className: string; size: keyof typeof SIZE }) {
  return (
    <span className={"flex gap-0.5 " + className}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={SIZE[size] + " shrink-0"} fill="currentColor" aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/** Five stars filled to `value` (fractions supported), optional number and review count. */
export function Stars({ value, count, size = "md", showValue = true }: {
  value: number; count?: number; size?: keyof typeof SIZE; showValue?: boolean;
}) {
  const v = Math.max(0, Math.min(5, value));
  const label = `5-аас ${v.toFixed(1)}` + (count !== undefined ? `, ${count} үнэлгээ` : "");
  return (
    <span className="inline-flex items-center gap-1.5 align-middle" role="img" aria-label={label}>
      <span className="relative inline-flex">
        <StarRow className="text-black/15 dark:text-white/20" size={size} />
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${(v / 5) * 100}%` }}>
          <StarRow className="text-amber-400" size={size} />
        </span>
      </span>
      {showValue && <span className="font-bold tabular-nums">{v.toFixed(1)}</span>}
      {count !== undefined && <span className="text-xs text-(--muted)">({count})</span>}
    </span>
  );
}

/** Compact pill: ★ 4.6 */
export function StarBadge({ value, suffix, count }: { value: number; suffix?: string; count?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300/60 dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-300/30"
      aria-label={`${value.toFixed(1)}/5${suffix ?? ""}` + (count !== undefined ? `, ${count} үнэлгээ` : "")}>
      <svg viewBox="0 0 24 24" className="size-3.5 text-amber-500 dark:text-amber-300" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg>
      <span className="tabular-nums">{value.toFixed(1)}{suffix}</span>
    </span>
  );
}

/** Clickable 1–5 star input. Use only inside client components. */
export function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <span className="inline-flex gap-0.5" role="radiogroup" aria-label="Үнэлгээ">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}/5`} onClick={() => onChange(n)}
          className={"rounded p-0.5 transition-transform hover:scale-115 " + (n <= value ? "text-amber-400" : "text-black/20 dark:text-white/25")}>
          <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg>
        </button>
      ))}
    </span>
  );
}
