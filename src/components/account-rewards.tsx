"use client";

// "Миний шагнал": what you've earned and how to get the next reward. Shown in the account menu.
import { BADGE_RULES, HATS, RINGS } from "@/lib/flair-types";
import { useFlair } from "./flair-provider";

export function AccountRewards({ name }: { name: string }) {
  const flair = useFlair(name);
  const s = flair?.stats ?? { ratingCount: 0, matches: 0, karma: 0, helped: 0, monthMinutes: 0 };
  const hat = HATS.find((h) => h.id === flair?.hat);
  const ring = RINGS.find((r) => r.id === flair?.ring);
  const nextHat = [...HATS].reverse().find((h) => s.rating === undefined || s.rating < h.minRating);
  const nextRing = [...RINGS].reverse().find((r) => s.matches < r.minMatches);
  const missingBadges = BADGE_RULES.filter((b) => !flair?.badges.some((e) => e.label === b.label) && !/[23]-р байр|Идэвхтэй/.test(b.label));

  return (
    <div className="mt-3 space-y-2 border-t border-(--line) pt-3 text-left text-xs">
      <p className="font-bold">Миний шагнал</p>
      <ul className="space-y-1">
        {hat && <li>{hat.emoji} {hat.label}</li>}
        {ring && <li><span className="mr-1 inline-block size-2.5 rounded-full align-middle" style={{ background: ring.color }} />{ring.label}</li>}
        {flair?.badges.map((b) => <li key={b.label}>{b.emoji} {b.label}</li>)}
        {!hat && !ring && !flair?.badges.length && <li className="text-(--muted)">Одоогоор шагнал алга.</li>}
      </ul>
      <p className="pt-1 font-bold">Дараагийн зорилт</p>
      <ul className="space-y-1 text-(--muted)">
        {nextHat && <li>{nextHat.emoji} Buddy үнэлгээ {nextHat.minRating.toFixed(1)}{s.rating !== undefined ? ` (одоо ${s.rating.toFixed(1)})` : ""}</li>}
        {nextRing && <li>◯ {nextRing.minMatches} Buddy холболт (одоо {s.matches})</li>}
        {missingBadges.slice(0, 2).map((b) => <li key={b.label}>{b.emoji} {b.hint}{b.label.includes("Форум") ? ` (одоо ${s.karma})` : b.label === "Ном хорхой" ? ` (одоо ${Math.floor(s.monthMinutes / 60)} цаг)` : ""}</li>)}
      </ul>
    </div>
  );
}
