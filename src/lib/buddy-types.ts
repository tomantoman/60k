import type { BuddyCollaboration } from "./db";

export const COLLABORATION: Record<BuddyCollaboration, string> = {
  study: "Хамт суралцах", project: "Төслийн баг", thesis: "Дипломын ажил",
};
export const PROGRAMS = ["Өдрийн хөтөлбөр", "Хамтарсан хөтөлбөр", "BTEC", "MBA"];
export const SKILLS = ["Excel", "Figma", "Git", "HTML/CSS", "Java", "JavaScript", "Power BI", "Python", "SQL", "UX/UI", "Бизнесийн шинжилгээ", "Судалгаа"];

export interface BuddyCard {
  id: string; name: string; year: number; group: string;
  skills: string[]; interests: string[]; collaboration: BuddyCollaboration[];
  bio: string; goal: string;
}
export interface BuddyProfileView extends BuddyCard { userId?: string; email: string }
export interface BuddyMatchView { id: string; createdAt: string; profile: BuddyCard; email: string; chatId?: string }
