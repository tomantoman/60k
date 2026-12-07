import { createHash, randomUUID } from "node:crypto";
import { stringList, textField } from "./api-input";
import type { readDb, BuddyActivity, BuddyMatch, SessionUser, StudyProfile } from "./db";
import { COLLABORATION, PROGRAMS, type BuddyCard, type BuddyMatchView } from "./buddy-types";

type Database = Awaited<ReturnType<typeof readDb>>;
const CONTACT_EMAIL = /[\w.!#$%&'*+\/=?^`{|}~-]+@[\w.-]+\.[\w-]+/gi;

function publicText(value: string) {
  return value.replace(CONTACT_EMAIL, "…");
}

export function isStudent(user: { role: string }) {
  return user.role === "student" || user.role === "buddy";
}

export function belongsTo(profile: StudyProfile, user: Pick<SessionUser, "id" | "email">) {
  return profile.userId ? profile.userId === user.id : profile.email === user.email;
}

export function profileCard(profile: StudyProfile): BuddyCard {
  return {
    id: profile.id, name: publicText(profile.name), year: profile.year, group: publicText(profile.group ?? profile.program),
    skills: profile.skills?.map(publicText) ?? [], interests: profile.interests?.map(publicText) ?? [],
    bio: publicText(profile.bio ?? profile.studyStyle), goal: publicText(profile.goal), collaboration: profile.collaboration ?? ["study"],
  };
}

export function profileView(profile: StudyProfile) {
  return { ...profileCard(profile), name: profile.name, group: profile.group ?? profile.program,
    skills: profile.skills ?? [], interests: profile.interests ?? [], bio: profile.bio ?? profile.studyStyle,
    goal: profile.goal, userId: profile.userId, email: profile.email };
}

export function parseBuddy(body: Record<string, unknown>) {
  const name = textField(body.name, 100);
  const group = textField(body.group, 60);
  const bio = textField(body.bio, 500);
  const goal = textField(body.goal, 280);
  const skills = stringList(body.skills, 15, 40);
  const interests = stringList(body.interests, 12, 40);
  const collaboration = stringList(body.collaboration, 3, 16);
  const year = body.year;
  if (!name || !PROGRAMS.includes(group) || !bio || !goal || !skills?.length || !interests || !collaboration?.length ||
      typeof year !== "number" || !Number.isInteger(year) || year < 1 || year > 6 ||
      collaboration.some((choice) => !Object.hasOwn(COLLABORATION, choice))) return null;
  return { name, year, group, bio, goal, skills, interests, collaboration: collaboration as NonNullable<StudyProfile["collaboration"]> };
}

export function saveProfile(db: Database, user: SessionUser, fields: NonNullable<ReturnType<typeof parseBuddy>>, previous?: StudyProfile) {
  const profile: StudyProfile = { id: previous?.id ?? randomUUID(), email: user.email, userId: user.id, age: previous?.age ?? user.age ?? 19,
    program: previous?.program ?? user.program ?? "ISM", courses: previous?.courses ?? [], studyStyle: previous?.studyStyle ?? fields.bio, ...fields };
  if (previous) Object.assign(previous, profile); else db.studyProfiles.unshift(profile);
  return profile;
}

export function getBuddyActivity(db: Database): BuddyActivity {
  if (db.buddyActivity) return db.buddyActivity;
  const data: BuddyActivity = { likes: [], matches: [], swipes: [] };
  const createdAt = new Date().toISOString();
  const pairs = new Set<string>();
  for (const from of db.studyProfiles) {
    for (const [choice, ids] of [["like", db.matches[from.email]], ["pass", db.passes[from.email]]] as const) {
      for (const toId of new Set(ids ?? [])) {
        if (from.id === toId || !db.studyProfiles.some((profile) => profile.id === toId)) continue;
        const swipe = { fromId: from.id, toId, choice, createdAt };
        data.swipes.push(swipe);
        if (choice === "pass") continue;
        data.likes.push({ id: createHash("sha256").update(JSON.stringify(["legacy-like", from.id, toId])).digest("hex"), fromId: from.id, toId, createdAt });
        const key = [from.id, toId].sort().join(":");
        if (pairs.has(key)) continue;
        const target = db.studyProfiles.find((profile) => profile.id === toId);
        if (target && db.matches[target.email]?.includes(from.id)) {
          pairs.add(key);
          data.matches.push({ id: createHash("sha256").update("legacy-match:" + key).digest("hex"), studentAId: from.id, studentBId: toId, createdAt });
        }
      }
    }
  }
  db.buddyActivity = data;
  return data;
}

export function matchView(db: Database, match: BuddyMatch, ownId: string): BuddyMatchView | null {
  const otherId = match.studentAId === ownId ? match.studentBId : match.studentBId === ownId ? match.studentAId : null;
  const target = db.studyProfiles.find((profile) => profile.id === otherId);
  if (!target) return null;
  const account = db.users.find((user) => belongsTo(target, user));
  return { id: match.id, createdAt: match.createdAt, profile: profileCard(target), email: target.email, chatId: account?.id };
}

export function removeProfile(db: Database, profile: StudyProfile) {
  const data = getBuddyActivity(db);
  db.studyProfiles = db.studyProfiles.filter((item) => item.id !== profile.id);
  data.likes = data.likes.filter((item) => item.fromId !== profile.id && item.toId !== profile.id);
  data.swipes = data.swipes.filter((item) => item.fromId !== profile.id && item.toId !== profile.id);
  data.matches = data.matches.filter((item) => item.studentAId !== profile.id && item.studentBId !== profile.id);
  for (const history of [db.matches, db.passes]) {
    delete history[profile.email];
    for (const [email, ids] of Object.entries(history)) history[email] = ids.filter((id) => id !== profile.id);
  }
}
