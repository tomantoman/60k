import Link from "next/link";
import type { Course, Mentor } from "@/lib/types";
import { Icon } from "./icon";
import { RequestButton } from "./request-modal";
import { Tag } from "./ui";

type Rating = { avg: number; count: number };

export function rankMentors(mentors: Mentor[], ratings: Record<string, Rating>) {
  function skillAverage(mentor: Mentor) {
    return mentor.skills.reduce((total, skill) => total + skill.level, 0) / Math.max(1, mentor.skills.length);
  }
  return [...mentors].sort((a, b) =>
    (ratings[b.id]?.avg ?? 0) - (ratings[a.id]?.avg ?? 0) || skillAverage(b) - skillAverage(a)
  );
}

export function MentorCard({ mentor, courses, rating }: { mentor: Mentor; courses: Course[]; rating?: Rating }) {
  const supportedCourses = courses.filter((course) => mentor.mentorsCourseIds.includes(course.id));
  return (
    <article className="portal-panel portal-tile flex min-w-0 flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="portal-avatar size-10" aria-hidden="true">{mentor.name.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <Link href={`/mentors/${mentor.id}`} className="font-bold hover:underline">{mentor.name}</Link>
          <p className="text-xs text-(--muted)">{mentor.program} · {mentor.year}-р курс</p>
        </div>
        {rating && <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-(--pale-gold) px-2 py-1 text-xs font-bold" aria-label={`${rating.avg}/5 · ${rating.count} үнэлгээ`}>
          <Icon name="star" className="size-3.5" />{rating.avg}
        </span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {mentor.skills.map((skill) => <Tag key={skill.name}>{skill.name} · {skill.level}/5</Tag>)}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-(--line) pt-3">
        <div className="flex flex-wrap gap-1 font-mono text-xs text-(--muted)">
          {supportedCourses.map(({ code }) => <span key={code}>{code}</span>)}
        </div>
        <RequestButton mentorId={mentor.id} mentorName={mentor.name}
          courses={supportedCourses.map(({ code, name }) => ({ code, name }))} />
      </div>
    </article>
  );
}
