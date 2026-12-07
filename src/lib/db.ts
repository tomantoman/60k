import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { isDemoDeployment } from "./demo-mode";
import { courses as seedCourses } from "./mock-data";
import type { Course } from "./types";

export type UserRole = "student" | "buddy" | "professor" | "admin";
export type BuddyStatus = "none" | "pending" | "approved" | "rejected";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  age?: number;
  year?: number;
  program?: string;
  /** For buddies */
  mentorId?: string;
  /** For students applying to become a buddy */
  buddyStatus: BuddyStatus;
  buddyCourses?: string[];
  buddyBio?: string;
  /** For professors */
  professorId?: string;
}

export type SessionUser = Omit<UserAccount, "password">;

export type RequestStatus = "pending" | "accepted" | "completed" | "declined";

export interface RequestFeedback {
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}

export interface HelpRequest {
  id: string;
  fromName: string;
  fromEmail: string;
  toMentorId: string;
  toMentorName: string;
  courseCode: string;
  helpTypes: string[];
  message: string;
  status: RequestStatus;
  reply?: string;
  feedback?: RequestFeedback;
  createdAt: string;
}

export interface StudyProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  year: number;
  program: string;
  courses: string[];
  studyStyle: string;
  goal: string;
  matchedByMe?: boolean;
  userId?: string;
  group?: string;
  skills?: string[];
  interests?: string[];
  bio?: string;
  collaboration?: BuddyCollaboration[];
}

export type BuddyCollaboration = "study" | "project" | "thesis";
export interface BuddyLike { id: string; fromId: string; toId: string; createdAt: string }
export interface BuddyMatch { id: string; studentAId: string; studentBId: string; createdAt: string }
export interface BuddyActivity {
  likes: BuddyLike[];
  matches: BuddyMatch[];
  swipes: { fromId: string; toId: string; choice: "like" | "pass"; createdAt: string }[];
}

export interface ProjectReview {
  id: string;
  professorName: string;
  professorEmail: string;
  comment: string;
  verdict: "approved" | "needs_work" | "featured";
  createdAt: string;
}

export interface StudentProject {
  id: string;
  title: string;
  courseCode: string;
  authorName: string;
  authorEmail: string;
  summary: string;
  repoUrl?: string;
  reviews: ProjectReview[];
  createdAt: string;
}

export interface InternshipListing {
  id: string;
  company: string;
  role: string;
  minRating: number;
  skills: string[];
  location: string;
  paid: boolean;
  applicants: string[]; // user emails
}

export interface FeedbackTicket {
  id: string;
  accountId?: string;
  category: "feedback" | "grievance";
  subject: string;
  message: string;
  status: "open" | "resolved";
  response?: string;
  createdAt: string;
}

interface DbSchema {
  buddyActivity?: BuddyActivity;
  courses: Course[];
  tickets: FeedbackTicket[];
  passes: Record<string, string[]>;
  sessions: Record<string, { userId: string; expiresAt: number }>;
  users: UserAccount[];
  requests: HelpRequest[];
  studyProfiles: StudyProfile[];
  matches: Record<string, string[]>; // userEmail -> matched profileIds
  projects: StudentProject[];
  internships: InternshipListing[];
  news: NewsPost[];
  forum: ForumPost[];
  studyLogs: StudyLog[];
}

/** Self-reported study time for the leaderboard (honour system). */
export interface StudyLog {
  id: string;
  userId: string;
  userName: string;
  minutes: number;
  courseCode?: string;
  note?: string;
  date: string; // YYYY-MM-DD the study happened
  createdAt: string;
}

/** Votes are stored per user: +1 up, -1 down. Score = sum. */
export type Votes = Record<string, 1 | -1>;

export interface ForumComment {
  id: string;
  parentId?: string; // reply to another comment
  authorId: string;
  authorName: string;
  body: string;
  votes: Votes;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  board: string; // see FORUM_BOARDS in src/lib/forum.ts
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  votes: Votes;
  comments: ForumComment[];
  createdAt: string;
}

export interface NewsPost {
  id: string;
  title: string;
  body: string;
  category: string; // e.g. "Сургалт", "Зарлал", "Арга хэмжээ", "Дадлага"
  authorName: string;
  authorEmail: string;
  createdAt: string;
}

const dataRoot = process.env.UNIHUB_DATA_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.env.UNIHUB_DATA_DIR)
  : isDemoDeployment()
    ? path.join(tmpdir(), "ufe-ism-portal")
    : path.join(process.cwd(), "data");
const DB_DIR = isDemoDeployment() ? path.join(dataRoot, "demo") : dataRoot;
const DB_PATH = path.join(DB_DIR, "db.json");

/** Demo study logs spread over the last 3 weeks, relative to when the server starts. */
function seedStudyLogs(): StudyLog[] {
  const people = [
    { userId: "u-buddy-tuvshin", userName: "Б.Түвшинбаяр", perDay: [150, 90, 0, 180, 120, 60, 200] },
    { userId: "u-buddy-nomin", userName: "Э.Номин-Эрдэнэ", perDay: [120, 150, 100, 0, 160, 140, 90] },
    { userId: "u-student-2", userName: "М.Сарнай", perDay: [60, 0, 90, 75, 0, 120, 45] },
    { userId: "u-student-1", userName: "Б.Тэмүүжин", perDay: [45, 60, 0, 30, 90, 0, 60] },
  ];
  const courses = ["APF221", "DBM121", "ISM221", "CGR431", "DBP221"];
  const logs: StudyLog[] = [];
  const now = Date.now();
  for (const person of people) {
    for (let day = 0; day < 21; day++) {
      const minutes = person.perDay[day % 7];
      if (!minutes) continue;
      const when = new Date(now - (day + 1) * 86_400_000);
      logs.push({ id: `seed-${person.userId}-${day}`, userId: person.userId, userName: person.userName,
        minutes: Math.round(minutes * (day < 7 ? 1 : 0.8)), courseCode: courses[(day + person.userName.length) % courses.length],
        date: when.toISOString().slice(0, 10), createdAt: when.toISOString() });
    }
  }
  return logs;
}

const INITIAL_DB: DbSchema = {
  courses: seedCourses,
  tickets: [],
  passes: {},
  sessions: {},
  users: [
    {
      id: "u-student-1",
      name: "Б.Тэмүүжин",
      email: "b25fa1789@ufe.edu.mn",
      password: "1234",
      role: "student",
      age: 19,
      year: 2,
      program: "Мэдээллийн системийн менежмент",
      buddyStatus: "none",
    },
    {
      id: "u-student-2",
      name: "М.Сарнай",
      email: "b25fa1412@ufe.edu.mn",
      password: "1234",
      role: "student",
      age: 19,
      year: 2,
      program: "Мэдээллийн системийн менежмент",
      buddyStatus: "pending",
      buddyCourses: ["ISM221", "EIWD215"],
      buddyBio: "Вэб хөгжүүлэлт болон HTML/CSS/JS дээр анхан шатны оюутнуудад тусалж чадна.",
    },
    {
      id: "u-buddy-tuvshin",
      name: "Б.Түвшинбаяр",
      email: "tuvshin@ufe.edu.mn",
      password: "1234",
      role: "buddy",
      age: 21,
      year: 4,
      program: "Мэдээллийн системийн менежмент",
      mentorId: "m-tuvshin",
      buddyStatus: "approved",
    },
    {
      id: "u-buddy-nomin",
      name: "Э.Номин-Эрдэнэ",
      email: "b23fa1042@ufe.edu.mn",
      password: "1234",
      role: "buddy",
      age: 20,
      year: 3,
      program: "Мэдээллийн системийн менежмент",
      mentorId: "m-nomin",
      buddyStatus: "approved",
    },
    {
      id: "u-prof-erdenetsetseg",
      name: "Г.Эрдэнэцэцэг",
      email: "erdenetsetseg.g@ufe.edu.mn",
      password: "1234",
      role: "professor",
      professorId: "p-erdenetsetseg",
      buddyStatus: "none",
    },
    {
      id: "u-prof-erdenesaikhan",
      name: "Л.Эрдэнэсайхан",
      email: "erdenesaikhan.l@ufe.edu.mn",
      password: "1234",
      role: "professor",
      professorId: "p-erdenesaikhan",
      buddyStatus: "none",
    },
    {
      id: "u-admin",
      name: "ISMD Админ",
      email: "admin@ufe.edu.mn",
      password: "admin123",
      role: "admin",
      buddyStatus: "none",
    },
  ],
  requests: [
    {
      id: "req-1",
      fromName: "Б.Тэмүүжин",
      fromEmail: "b25fa1789@ufe.edu.mn",
      toMentorId: "m-tuvshin",
      toMentorName: "Б.Түвшинбаяр",
      courseCode: "DBM121",
      helpTypes: ["Лаборатори / Даалгавар", "Ойлгогдохгүй сэдэв"],
      message: "SQL JOIN болон 3NF нормчлол дээр жишээ тайлбар авъя.",
      status: "completed",
      reply: "Мягмар гарагт 16:30-аас B702 хавьцаа уулзаж тайлбарласан.",
      feedback: {
        rating: 5,
        comment: "Маш ойлгомжтой, жишээн дээр сайн тайлбарлаж өгсөн!",
        createdAt: "2026-12-06T12:00:00.000Z",
      },
      createdAt: "2026-12-06T10:30:00.000Z",
    },
    {
      id: "req-2",
      fromName: "М.Сарнай",
      fromEmail: "b25fa1412@ufe.edu.mn",
      toMentorId: "m-nomin",
      toMentorName: "Э.Номин-Эрдэнэ",
      courseCode: "CGR431",
      helpTypes: ["Төслийн зөвлөгөө"],
      message: "Figma дээр auto-layout болон дизайн системээ цэгцлэхэд зөвлөгөө хэрэгтэй байна.",
      status: "accepted",
      reply: "Лхагва 15:00-аас Figma файлаа хуваалцаад хамт харъя.",
      feedback: {
        rating: 4,
        comment: "Зөвлөгөө хэрэгтэй байсан, гэхдээ уулзалтын цаг хойшилсон.",
        createdAt: "2026-12-07T06:00:00.000Z",
      },
      createdAt: "2026-12-07T04:15:00.000Z",
    },
  ],
  studyProfiles: [
    {
      id: "sp-1",
      name: "М.Сарнай",
      email: "b25fa1412@ufe.edu.mn",
      age: 19,
      year: 2,
      program: "ISM",
      group: "Өдрийн хөтөлбөр",
      courses: ["ISA231", "SWE331", "EIWD215"],
      studyStyle: "Орой 18:00-20:00 номын санд эсвэл Discord дээр хамт код бичих",
      goal: "Шалгалтад хамт бэлдэх, лабораторийн даалгавар хуваалцах",
    },
    {
      id: "sp-2",
      name: "Б.Тэмүүлэн",
      email: "b25fa1603@ufe.edu.mn",
      age: 19,
      year: 2,
      program: "ISM",
      group: "Хамтарсан хөтөлбөр",
      courses: ["APF221", "DBM121", "ISA231"],
      studyStyle: "Өдрийн цагаар B байранд хамт бодлого бодох",
      goal: "Алгоритм ба SQL дадлага хамт хийх",
    },
    {
      id: "sp-3",
      name: "Г.Анужин",
      email: "b24fa1190@ufe.edu.mn",
      age: 20,
      year: 3,
      program: "ISM",
      group: "BTEC",
      courses: ["ISA332", "SWE331", "DBP221"],
      studyStyle: "Амралтын өдрүүдэд онлайн уулзаж төсөл дээр суух",
      goal: "Python өгөгдлийн шинжилгээ ба бизнесийн шинжилгээний баг бүрдүүлэх",
    },
  ],
  matches: {},
  studyLogs: seedStudyLogs(),
  forum: [
    {
      id: "fp-1",
      board: "courses",
      title: "APF221 бие даалт 2: рекурсийн бодлогыг яаж эхлэх вэ?",
      body: "Ханойн цамхгийн бодлого дээр гацчихлаа. Суурь тохиолдлоо зөв бичсэн мэт боловч stack overflow гараад байна. Хэн нэгэн ерөнхий санааг нь тайлбарлаж өгөөч.",
      authorId: "u-student-2", authorName: "М.Сарнай",
      votes: { "u-student-1": 1, "u-buddy-tuvshin": 1, "u-buddy-nomin": 1 },
      comments: [
        { id: "fc-1", authorId: "u-buddy-tuvshin", authorName: "Б.Түвшинбаяр", createdAt: "2026-12-07T05:10:00.000Z",
          body: "n == 0 үед шууд return хийж байгаа эсэхээ шалгаарай. Дараа нь n-1 дискийг туслах шон руу, том дискийг зорилтот шон руу, n-1 дискийг дахин зорилтот шон руу зөөнө. Гурван алхам л байгаа.",
          votes: { "u-student-2": 1, "u-student-1": 1 } },
        { id: "fc-2", parentId: "fc-1", authorId: "u-student-2", authorName: "М.Сарнай", createdAt: "2026-12-07T05:30:00.000Z",
          body: "Баярлалаа! Суурь тохиолдолд n == 1 гэж бичсэн байсан нь асуудал байж.", votes: { "u-buddy-tuvshin": 1 } },
      ],
      createdAt: "2026-12-07T04:40:00.000Z",
    },
    {
      id: "fp-2",
      board: "setup",
      title: "Mac M-чип дээр SQL Server ажиллуулах арга (DBM121)",
      body: "DBM121-д SQL Server хэрэгтэй, гэхдээ Apple Silicon дээр шууд суудаггүй. Би Docker дээр Azure SQL Edge ажиллуулаад Azure Data Studio-гоор холбогдож байна. Алхам алхмаар бичсэн тэмдэглэлээ доор хуваалцлаа.\n\n1. Docker Desktop суулгах\n2. docker run -e ACCEPT_EULA=1 -e MSSQL_SA_PASSWORD=... -p 1433:1433 mcr.microsoft.com/azure-sql-edge\n3. Azure Data Studio-гоор localhost,1433 руу холбогдох",
      authorId: "u-buddy-tuvshin", authorName: "Б.Түвшинбаяр",
      votes: { "u-student-1": 1, "u-student-2": 1, "u-buddy-nomin": 1, "u-admin": 1 },
      comments: [
        { id: "fc-3", authorId: "u-student-1", authorName: "Б.Тэмүүжин", createdAt: "2026-12-06T10:00:00.000Z",
          body: "Linux дээр ч яг адилхан ажиллаж байна. Маш хэрэгтэй пост!", votes: { "u-buddy-tuvshin": 1 } },
      ],
      createdAt: "2026-12-06T08:15:00.000Z",
    },
    {
      id: "fp-3",
      board: "teams",
      title: "ISM хакатонд баг хайж байна: frontend хүн хэрэгтэй",
      body: "Бид 3 хүнтэй баг, backend ба өгөгдлийн хэсэг бэлэн. React эсвэл Next.js мэддэг 1-2 хүн хайж байна. Сонирхвол коммент үлдээгээрэй.",
      authorId: "u-student-1", authorName: "Б.Тэмүүжин",
      votes: { "u-student-2": 1, "u-buddy-nomin": 1 },
      comments: [
        { id: "fc-4", authorId: "u-buddy-nomin", authorName: "Э.Номин-Эрдэнэ", createdAt: "2026-12-07T02:20:00.000Z",
          body: "Figma дээр UI дизайн хийж өгч чадна. Frontend-ийн хувьд HTML/CSS мэднэ.", votes: { "u-student-1": 1 } },
      ],
      createdAt: "2026-12-07T01:00:00.000Z",
    },
    {
      id: "fp-4",
      board: "career",
      title: "Анхны дадлагын ярилцлагад юу асуудаг вэ?",
      body: "Дараа долоо хоногт Junior Data & BI дадлагын ярилцлагатай. SQL-ийн ямар түвшний асуулт асуудаг талаар туршлагатай хүмүүс хуваалцаач.",
      authorId: "u-buddy-nomin", authorName: "Э.Номин-Эрдэнэ",
      votes: { "u-buddy-tuvshin": 1, "u-student-2": 1 },
      comments: [
        { id: "fc-5", authorId: "u-buddy-tuvshin", authorName: "Б.Түвшинбаяр", createdAt: "2026-12-05T13:00:00.000Z",
          body: "JOIN, GROUP BY, window function (ROW_NUMBER) их асуудаг. Мөн өмнө хийсэн төслөө товч танилцуулахад бэлдээрэй.", votes: { "u-buddy-nomin": 1, "u-student-1": 1 } },
      ],
      createdAt: "2026-12-05T11:30:00.000Z",
    },
    {
      id: "fp-5",
      board: "general",
      title: "B байрны номын санд оройн цагаар хамт хичээллэх хүн байна уу?",
      body: "Шалгалтын өмнө Даваа–Пүрэв 18:00-20:00 цагт хамт давтах хүмүүсийг урьж байна. Ямар ч курс байж болно.",
      authorId: "u-student-2", authorName: "М.Сарнай",
      votes: { "u-student-1": 1 },
      comments: [],
      createdAt: "2026-12-04T09:00:00.000Z",
    },
    {
      id: "fp-6",
      board: "courses",
      title: "ISM221: BPMN диаграммын жишээ материал",
      body: "Бизнес процессын диаграмм зурахад тусалсан үнэгүй эх сурвалжууд: bpmn.io (онлайн зурагч), Camunda-ийн BPMN tutorial. Өөр сайн материал мэдэх бол нэмээрэй.",
      authorId: "u-buddy-nomin", authorName: "Э.Номин-Эрдэнэ",
      votes: { "u-student-1": 1, "u-student-2": 1, "u-buddy-tuvshin": -1 },
      comments: [],
      createdAt: "2026-12-03T07:45:00.000Z",
    },
  ],
  projects: [
    {
      id: "proj-1",
      title: "UFE Оюутны хичээлийн хуваарь ба тэмдэглэлийн вэб апп",
      courseCode: "SWE334",
      authorName: "Б.Тэмүүжин",
      authorEmail: "b25fa1789@ufe.edu.mn",
      summary: "Next.js болон PostgreSQL ашиглан оюутнууд хичээлийн даалгавар, дедлайнаа нэг дор хянах систем.",
      repoUrl: "https://github.com/tomantoman/60k",
      reviews: [
        {
          id: "rev-1",
          professorName: "Жишээ багш (демо)",
          professorEmail: "demo.teacher@example.edu",
          comment: "Маш хэрэгцээтэй санаа байна. Өгөгдлийн сангийн ER диаграммаа нэмж хавсаргавал бүр сайн.",
          verdict: "approved",
          createdAt: "2026-12-06T09:00:00.000Z",
        },
      ],
      createdAt: "2026-12-05T15:00:00.000Z",
    },
    {
      id: "proj-2",
      title: "Автобусны чиглэл ба цагийн ачаалал таамаглах Python загвар",
      courseCode: "DBP221",
      authorName: "М.Сарнай",
      authorEmail: "b25fa1412@ufe.edu.mn",
      summary: "Улаанбаатар хотын нийтийн тээврийн нээлттэй өгөгдөл дээр Pandas/Scikit-learn ашиглан ачаалал шинжлэх.",
      repoUrl: "https://github.com/example/ub-bus-ml",
      reviews: [],
      createdAt: "2026-12-07T02:00:00.000Z",
    },
  ],
  internships: [
    {
      id: "int-1",
      company: "Голомт Банк · Дижитал Банк",
      role: "Junior Data & BI Intern",
      minRating: 4.0,
      skills: ["SQL", "Python", "Power BI"],
      location: "Улаанбаатар (Төв оффис)",
      paid: true,
      applicants: [],
    },
    {
      id: "int-2",
      company: "Unitel Group",
      role: "Frontend / UX Engineering Intern",
      minRating: 4.5,
      skills: ["React / Next.js", "Figma", "TypeScript"],
      location: "Улаанбаатар (Hybrid)",
      paid: true,
      applicants: [],
    },
    {
      id: "int-3",
      company: "AND Global",
      role: "Software & Systems Analyst Intern",
      minRating: 4.2,
      skills: ["Системийн шинжилгээ", "API", "Git"],
      location: "Улаанбаатар",
      paid: true,
      applicants: [],
    },
  ],
  news: [
    {
      id: "news-1",
      title: "2026–2027 оны хаврын улиралд ISM тэнхимээс санал болгох сонгон хичээлүүд",
      body: "Хаврын улиралд Мэдээллийн системийн менежментийн тэнхимээс UX/UI дизайн, Python өгөгдлийн шинжилгээ, Хиймэл оюуны үндэс зэрэг сонгон хичээлүүд орно. Хичээл сонголт 12-р сарын 15-наас эхэлнэ. Хичээл бүрийн шаардлагатай програм, Mac/Linux дэмжлэгийг Хичээлүүд хэсгээс харна уу.",
      category: "Сургалт",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-12-07T03:21:00.000Z",
    },
    {
      id: "news-2",
      title: "📢 ISM тэнхимийн намрын улирлын эцсийн шалгалтын хуваарь",
      body: "Тэнхимийн хичээлүүдийн эцсийн шалгалтын хуваарь гарлаа. Шалгалтын өрөө, цагийг Moodle болон InfoSys системээс шалгана уу. Хуваарьтай давхцал гарвал тэнхимийн B702 өрөөнд 12-р сарын 10-аас өмнө хандана уу.",
      category: "Зарлал",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-12-02T05:25:00.000Z",
    },
    {
      id: "news-3",
      title: "ISM оюутны хакатон 2026: бүртгэл эхэллээ",
      body: "Мэдээллийн системийн менежментийн оюутнуудад зориулсан хакатон 12-р сарын 20-21-нд болно. 3–5 хүний баг бүрдүүлж, их сургуулийн оюутнуудад хэрэгтэй дижитал шийдэл боловсруулна. Багаа Buddy хэсгээр олж болно.",
      category: "Арга хэмжээ",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-11-28T02:00:00.000Z",
    },
    {
      id: "news-4",
      title: "Дипломын ажлын сэдэв сонголт эхэллээ",
      body: "4-р курсын оюутнууд дипломын ажлын сэдвээ 1-р сарын 15-ны дотор удирдагч багштайгаа зөвлөлдөж баталгаажуулна. Сэдвийн жагсаалт болон удирдагч багш нарын мэдээллийг тэнхимээс авна уу.",
      category: "Сургалт",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-11-25T06:30:00.000Z",
    },
    {
      id: "news-5",
      title: "Хаврын улирлын дадлагын байрууд нээгдлээ",
      body: "Хамтрагч байгууллагуудаас өгөгдлийн шинжилгээ, frontend хөгжүүлэлт, системийн шинжилгээний чиглэлээр дадлагын байр зарлагдлаа. Дэлгэрэнгүй мэдээлэл болон шаардлагыг Дадлага хэсгээс харна уу.",
      category: "Дадлага",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-11-20T01:10:00.000Z",
    },
    {
      id: "news-6",
      title: "Python ба SQL дадлагын сургалт: Мягмар гараг бүр",
      body: "Тэнхимийн лабораторид Python болон SQL-ийн нэмэлт дадлагын сургалт Мягмар гараг бүр 16:00 цагаас явагдана. Бүх курсын оюутнууд хамрагдах боломжтой. Зөөврийн компьютераа авчирна уу.",
      category: "Арга хэмжээ",
      authorName: "ISM тэнхим",
      authorEmail: "ism@ufe.edu.mn",
      createdAt: "2026-11-14T04:00:00.000Z",
    },
  ],
};

let loadedDb: Promise<DbSchema> | undefined;
let pendingWrite: Promise<void> = Promise.resolve();

function cloneInitial(): DbSchema {
  return JSON.parse(JSON.stringify(INITIAL_DB)) as DbSchema;
}

/**
 * Shared storage for deployments with several server instances (Vercel): when Upstash Redis is
 * connected (Vercel Marketplace -> Upstash for Redis), the whole JSON database is kept under one
 * Redis key so every instance sees the same data. Without it, the local JSON file is used.
 */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const REDIS_KEY = isDemoDeployment() ? "ism-portal:db:demo" : "ism-portal:db";
export const usesSharedStorage = () => !!(REDIS_URL && REDIS_TOKEN);

async function redis(command: string[]): Promise<unknown> {
  const res = await fetch(REDIS_URL!, { method: "POST", headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command), cache: "no-store" });
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || data.error) throw new Error("Redis: " + (data.error ?? res.status));
  return data.result;
}

async function loadRaw(): Promise<string | null> {
  if (usesSharedStorage()) return (await redis(["GET", REDIS_KEY])) as string | null;
  try {
    return await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function initialDb(): DbSchema {
  const initial = cloneInitial();
  if (isDemoDeployment()) {
    const samples = [
      { userId: "u-student-1", name: "Демо · Тэмүүлэн", skills: ["SQL", "Python"], interests: ["Өгөгдөл"], collaboration: ["study", "project"] as BuddyCollaboration[] },
      { userId: "u-buddy-tuvshin", name: "Демо · Наран", skills: ["SQL", "Figma"], interests: ["Дизайн", "Өгөгдөл"], collaboration: ["project", "thesis"] as BuddyCollaboration[] },
    ];
    for (const sample of samples) {
      const account = initial.users.find((user) => user.id === sample.userId);
      if (!account) continue;
      initial.studyProfiles.unshift({ ...sample, name: account.name, id: "demo-buddy-" + account.id, email: account.email, year: account.year ?? 2, age: 19,
        group: "Өдрийн хөтөлбөр", program: "ISM", courses: ["ISM221"], studyStyle: "Багаар суралцах", bio: "Хичээлийн сэдвээ багаар давтах дуртай.",
        goal: "Сургалтын төсөл дээр хамтарч ажиллах" });
    }
  }
  return initial;
}

export async function readPersistedDb(): Promise<DbSchema> {
  const raw = await loadRaw();
  if (raw === null) return initialDb();
  return { ...cloneInitial(), ...(JSON.parse(raw) as Partial<DbSchema>) };
}

export function readDb() {
  // Shared storage: read fresh on every request so changes from other instances are seen.
  if (usesSharedStorage()) return readPersistedDb();
  loadedDb ??= readPersistedDb().catch((error) => {
    loadedDb = undefined;
    throw error;
  });
  return loadedDb;
}

export async function writeDb(db: DbSchema): Promise<void> {
  const snapshot = JSON.stringify(db, null, 2);
  const write = pendingWrite.then(async () => {
    if (usesSharedStorage()) { await redis(["SET", REDIS_KEY, snapshot]); return; }
    await fs.mkdir(DB_DIR, { recursive: true });
    const temporaryPath = path.join(DB_DIR, `.db-${randomUUID()}.tmp`);
    try {
      await fs.writeFile(temporaryPath, snapshot, { encoding: "utf8", mode: 0o600 });
      await fs.rename(temporaryPath, DB_PATH);
    } finally {
      await fs.unlink(temporaryPath).catch(() => {});
    }
  });
  pendingWrite = write.catch(() => {});
  await write;
}

export function isSeedAccount(id: string) {
  return INITIAL_DB.users.some((user) => user.id === id);
}

export function stripPassword(u: UserAccount): SessionUser {
  const { password: _pw, ...rest } = u;
  void _pw;
  return rest;
}

export async function listRequests(): Promise<HelpRequest[]> {
  const db = await readDb();
  return [...db.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getBuddyRatings(): Promise<Record<string, { avg: number; count: number; feedbacks: RequestFeedback[] }>> {
  const db = await readDb();
  const map: Record<string, { sum: number; count: number; feedbacks: RequestFeedback[] }> = {};
  for (const r of db.requests) {
    if (!r.feedback) continue;
    if (!map[r.toMentorId]) map[r.toMentorId] = { sum: 0, count: 0, feedbacks: [] };
    map[r.toMentorId].sum += r.feedback.rating;
    map[r.toMentorId].count += 1;
    map[r.toMentorId].feedbacks.push(r.feedback);
  }
  const out: Record<string, { avg: number; count: number; feedbacks: RequestFeedback[] }> = {};
  for (const [k, v] of Object.entries(map)) {
    out[k] = {
      avg: Number((v.sum / v.count).toFixed(1)),
      count: v.count,
      feedbacks: v.feedbacks,
    };
  }
  return out;
}
