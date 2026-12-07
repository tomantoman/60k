// Data access layer. Pages call only these functions.
// To move to a real database/API, change the function bodies here; the pages stay the same.
import { connection } from "next/server";
import { readPersistedDb } from "./db";
import { mentors, professors } from "./mock-data";

export async function getCourses() {
  await connection();
  return (await readPersistedDb()).courses;
}
export async function getCourse(id: string) {
  return (await getCourses()).find((c) => c.id === id);
}

export async function getMentors() {
  return mentors;
}
export async function getMentor(id: string) {
  return mentors.find((m) => m.id === id);
}
export async function getMentorsForCourse(courseId: string) {
  return mentors.filter((m) => m.mentorsCourseIds.includes(courseId));
}

export async function getProfessors() {
  return professors;
}
export async function getProfessor(id: string) {
  return professors.find((p) => p.id === id);
}
export async function getProfessorsByIds(ids: string[]) {
  return professors.filter((p) => ids.includes(p.id));
}
export async function getCoursesByIds(ids: string[]) {
  return (await getCourses()).filter((c) => ids.includes(c.id));
}
