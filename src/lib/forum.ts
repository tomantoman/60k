// Forum boards and shared helpers (safe to import in client components).
export const FORUM_BOARDS = [
  { id: "general", name: "Ерөнхий", description: "Тэнхим, оюутны амьдрал, ерөнхий яриа" },
  { id: "courses", name: "Хичээлийн асуулт", description: "Даалгавар, бие даалт, шалгалтын асуултууд" },
  { id: "setup", name: "Програм & тохиргоо", description: "Програм суулгах, Mac/Linux/Windows тохиргоо" },
  { id: "teams", name: "Баг & төсөл", description: "Төслийн баг, хакатон, хамтрагч хайх" },
  { id: "career", name: "Дадлага & карьер", description: "Дадлага, ярилцлага, ажлын туршлага" },
] as const;

export type ForumSort = "hot" | "new" | "top";

export const boardName = (id: string) => FORUM_BOARDS.find((board) => board.id === id)?.name ?? id;

/** Reddit-style "hot": score decays with age (hours). */
export function hotness(score: number, createdAt: string) {
  const hours = (Date.now() - new Date(createdAt).getTime()) / 3_600_000;
  return (score + 1) / Math.pow(hours + 2, 1.5);
}

export function timeAgo(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "дөнгөж сая";
  if (minutes < 60) return `${minutes} минутын өмнө`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} цагийн өмнө`;
  return `${Math.round(hours / 24)} өдрийн өмнө`;
}

export interface CommentView {
  id: string; parentId?: string; authorName: string; body: string; createdAt: string;
  score: number; myVote: number; canDelete: boolean;
}
export interface PostView {
  id: string; board: string; title: string; body: string; authorName: string; createdAt: string;
  score: number; myVote: number; commentCount: number; canDelete: boolean; comments?: CommentView[];
}
