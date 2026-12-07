// Avatar rewards ("flair"), safe to import in client components.
// Rules live here so the account menu can show how to earn the next one.

export type Hat = "cap" | "tophat" | "crown";
export type Ring = "bronze" | "silver" | "gold";

export interface Flair {
  hat?: Hat;
  ring?: Ring;
  badges: { emoji: string; label: string }[];
  stats: { rating?: number; ratingCount: number; matches: number; karma: number; helped: number };
}

export const HATS: { id: Hat; emoji: string; label: string; minRating: number }[] = [
  { id: "crown", emoji: "👑", label: "Титэм: Buddy үнэлгээ 5.0", minRating: 5 },
  { id: "tophat", emoji: "🎩", label: "Цилиндр малгай: Buddy үнэлгээ 4.5+", minRating: 4.5 },
  { id: "cap", emoji: "🧢", label: "Малгай: Buddy үнэлгээ 4.0+", minRating: 4 },
];

export const RINGS: { id: Ring; color: string; label: string; minMatches: number }[] = [
  { id: "gold", color: "#f5b301", label: "Алтан хүрээ: 5+ Buddy холболт", minMatches: 5 },
  { id: "silver", color: "#a3acb9", label: "Мөнгөн хүрээ: 3+ Buddy холболт", minMatches: 3 },
  { id: "bronze", color: "#c77b3a", label: "Хүрэл хүрээ: 1+ Buddy холболт", minMatches: 1 },
];

export const BADGE_RULES = [
  { emoji: "⭐", label: "Форумын од", hint: "Форумд 10+ дэмжлэг авах", test: (s: Flair["stats"]) => s.karma >= 10 },
  { emoji: "💬", label: "Идэвхтэй гишүүн", hint: "Форумд 3+ дэмжлэг авах", test: (s: Flair["stats"]) => s.karma >= 3 && s.karma < 10 },
  { emoji: "🤝", label: "Туслагч", hint: "Buddy-ээр 1+ оюутанд туслах", test: (s: Flair["stats"]) => s.helped >= 1 },
];

export function flairFromStats(stats: Flair["stats"]): Flair {
  const hat = stats.rating !== undefined ? HATS.find((h) => stats.rating! >= h.minRating)?.id : undefined;
  const ring = RINGS.find((r) => stats.matches >= r.minMatches)?.id;
  const badges = BADGE_RULES.filter((b) => b.test(stats)).map(({ emoji, label }) => ({ emoji, label }));
  return { hat, ring, badges, stats };
}
