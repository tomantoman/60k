// Generated avatar: initials on a colour derived from the name, so a person always gets the same one.
const PALETTE = ["#17684e", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0891b2", "#4d7c0f", "#b45309", "#be123c", "#4f46e5"];
const SIZE = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-13 text-lg" } as const;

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
  return (
    <span aria-hidden="true" style={{ background: avatarColor(name) }}
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold tracking-tight text-white select-none ${SIZE[size]} ${className}`}>
      {initials(name)}
    </span>
  );
}
