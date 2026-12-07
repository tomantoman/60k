// Study-hours leaderboard helpers (safe for client and server).
export type StudyPeriod = "week" | "month" | "all";
export const PERIOD_LABEL: Record<StudyPeriod, string> = { week: "Сүүлийн 7 хоног", month: "Сүүлийн 30 хоног", all: "Бүх цаг" };

export const MAX_MINUTES_PER_LOG = 12 * 60;
export const MAX_MINUTES_PER_DAY = 16 * 60;

/** First day (YYYY-MM-DD) included in the period. Rolling windows, so the board is never empty on a Monday. */
export function periodStart(period: StudyPeriod, now = new Date()): string {
  if (period === "all") return "0000-00-00";
  return new Date(now.getTime() - (period === "week" ? 6 : 29) * 86_400_000).toISOString().slice(0, 10);
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  minutes: number;
  days: number; // distinct days studied in the period
  isMe: boolean;
}

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h && m ? `${h} цаг ${m} мин` : h ? `${h} цаг` : `${m} мин`;
}

/** Rank users by minutes in the period; ties share a rank. */
export function rankStudy(logs: { userId: string; userName: string; minutes: number; date: string }[], period: StudyPeriod, meId?: string, now = new Date()): LeaderboardRow[] {
  const from = periodStart(period, now);
  const totals = new Map<string, { name: string; minutes: number; days: Set<string> }>();
  for (const log of logs) {
    if (log.date < from) continue;
    const row = totals.get(log.userId) ?? { name: log.userName, minutes: 0, days: new Set<string>() };
    row.minutes += log.minutes; row.days.add(log.date); row.name = log.userName;
    totals.set(log.userId, row);
  }
  const sorted = [...totals].sort((a, b) => b[1].minutes - a[1].minutes);
  return sorted.map(([userId, row], i) => ({
    rank: i > 0 && sorted[i - 1][1].minutes === row.minutes ? 0 : i + 1, // fixed below
    userId, name: row.name, minutes: row.minutes, days: row.days.size, isMe: userId === meId,
  })).map((row, i, all) => ({ ...row, rank: row.rank || all.slice(0, i).reverse().find((r) => r.rank)!.rank }));
}
