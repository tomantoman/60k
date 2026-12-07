// Computes everyone's avatar rewards from existing activity. Keyed by display name,
// because most views (forum, projects, requests) only carry the author's name.
import { getBuddyActivity } from "./buddy";
import { getBuddyRatings, readDb } from "./db";
import { flairFromStats, type Flair } from "./flair-types";
import { periodStart, rankStudy } from "./study";

export async function computeFlair(): Promise<Record<string, Flair>> {
  const [db, ratings] = await Promise.all([readDb(), getBuddyRatings()]);
  const stats = new Map<string, Flair["stats"]>();
  const get = (name: string) => {
    if (!stats.has(name)) stats.set(name, { ratingCount: 0, matches: 0, karma: 0, helped: 0, monthMinutes: 0 });
    return stats.get(name)!;
  };

  // Buddy rating -> hat. Ratings are keyed by mentor id; find the account (or mentor profile) name.
  for (const [mentorId, r] of Object.entries(ratings)) {
    const account = db.users.find((u) => u.mentorId === mentorId || u.id === mentorId);
    if (!account) continue;
    Object.assign(get(account.name), { rating: r.avg, ratingCount: r.count });
  }
  // Requests completed or accepted as a Buddy -> "helped"
  for (const request of db.requests) {
    if (request.status === "accepted" || request.status === "completed") get(request.toMentorName).helped += 1;
  }
  // Buddy matches -> avatar ring
  const activity = getBuddyActivity(db);
  const profileName = (id: string) => {
    const profile = db.studyProfiles.find((p) => p.id === id);
    if (!profile) return undefined;
    return db.users.find((u) => u.id === profile.userId || u.email === profile.email)?.name ?? profile.name;
  };
  for (const match of activity.matches) {
    for (const id of [match.studentAId, match.studentBId]) {
      const name = profileName(id);
      if (name) get(name).matches += 1;
    }
  }
  // Forum upvotes received -> badges
  const karma = (votes: Record<string, number>) => Object.values(votes).reduce((sum, v) => sum + v, 0);
  for (const post of db.forum) {
    get(post.authorName).karma += karma(post.votes);
    for (const comment of post.comments) if (comment.authorId) get(comment.authorName).karma += karma(comment.votes);
  }

  // Study leaderboard -> weekly medals (top 3) and monthly hours
  for (const row of rankStudy(db.studyLogs, "week")) if (row.rank <= 3) get(row.name).weekRank = row.rank;
  const monthFrom = periodStart("month");
  for (const log of db.studyLogs) if (log.date >= monthFrom) get(log.userName).monthMinutes += log.minutes;

  return Object.fromEntries([...stats].map(([name, s]) => [name, flairFromStats(s)]));
}
