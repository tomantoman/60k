// Shared data types for the platform.
// When a real database is added, keep these shapes and change only src/lib/queries.ts.

// ---------- 1. Courses ----------

/** How well a program runs on an operating system. */
export type Support = "native" | "partial" | "none";

export interface Software {
  name: string;
  windows: Support;
  mac: Support;
  linux: Support;
  /** e.g. "Apple Silicon needs Rosetta", "use the web version on Linux" */
  notes?: string;
  /** A free or cross-platform alternative, if one exists */
  alternative?: string;
}

export interface Course {
  id: string; // URL slug, e.g. "cs101"
  code: string; // official course code
  name: string;
  department: string;
  credits: number;
  semester: "Fall" | "Spring" | "Both";
  description: string;
  topics: string[];
  software: Software[];
  professorIds: string[];
}

// ---------- 2. Mentors ----------

/**
 * Grades and skills are kept apart on purpose:
 *  - grades are official results (later: imported or verified by the university)
 *  - skills are practical abilities (later: assessed by the evaluation system)
 */
export interface Grade {
  courseId: string;
  grade: string; // e.g. "A", "A-", "95"
  semester: string; // e.g. "Fall 2025"
  verified: boolean;
}

export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export interface Skill {
  name: string;
  level: SkillLevel;
  /** How the skill was evaluated. TODO: replace with the real evaluation system */
  evaluatedBy?: string;
}

export interface Mentor {
  id: string;
  name: string;
  program: string; // e.g. "MSc Computer Science"
  year: number;
  bio: string;
  contact: string;
  mentorsCourseIds: string[];
  availability: string;
  grades: Grade[];
  skills: Skill[];
}

// ---------- 3. Professors ----------

/** Rules: description only. No ratings, scores or reviews of professors. */
export interface Professor {
  id: string;
  name: string;
  title: string; // e.g. "Associate Professor"
  department: string;
  email: string;
  office?: string;
  officeHours?: string;
  courseIds: string[];
  teachingStyle: {
    format: string; // lectures, flipped class, labs...
    assessment: string; // how grading works
    description: string;
  };
  /** Practical advice for students taking this professor's courses */
  advice: string[];
}
