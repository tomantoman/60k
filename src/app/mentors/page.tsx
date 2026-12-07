import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplyBuddyBox } from "@/components/apply-buddy-box";
import { MentorCard, rankMentors } from "@/components/mentor-card";
import { PageHeader } from "@/components/ui";
import { getBuddyRatings } from "@/lib/db";
import { getCourses, getMentors } from "@/lib/queries";
import { getSessionFromCookie } from "@/lib/session";

export const metadata: Metadata = { title: "Buddy" };

export default function MentorsPage() {
  return (
    <>
      <PageHeader title="Buddy" subtitle="Хичээлээр туслах оюутнууд" />
      <Suspense fallback={<p role="status" className="text-sm text-(--muted)">Ачааллаж байна…</p>}>
        <MentorsContent />
      </Suspense>
    </>
  );
}

async function MentorsContent() {
  const [mentors, courses, ratings, sessionUser] = await Promise.all([
    getMentors(), getCourses(), getBuddyRatings(), getSessionFromCookie(),
  ]);

  return (
    <>
      <ApplyBuddyBox user={sessionUser} />
      <div className="grid gap-3 xl:grid-cols-2">
        {rankMentors(mentors, ratings).map((mentor) =>
          <MentorCard key={mentor.id} mentor={mentor} courses={courses} rating={ratings[mentor.id]} />
        )}
      </div>
    </>
  );
}
