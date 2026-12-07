import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { ProductionLoginPanel } from "@/components/production-login-panel";
import { MentorCard, rankMentors } from "@/components/mentor-card";
import { PortalHero } from "@/components/portal-hero";
import { PortalSectionHeading, PortalTiles } from "@/components/portal-tiles";
import { ListContainer, ListRow, SEMESTER_LABEL, Tag } from "@/components/ui";
import { getBuddyRatings, readDb, type RequestStatus } from "@/lib/db";
import { getCourses, getMentors, getProfessors } from "@/lib/queries";
import { getSessionFromCookie } from "@/lib/session";

const STATUS: Record<RequestStatus, string> = {
  pending: "Хүлээгдэж буй",
  accepted: "Зөвшөөрсөн",
  completed: "Дууссан",
  declined: "Татгалзсан",
};

export default function Home() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-(--muted)">Ачааллаж байна…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const user = await getSessionFromCookie();

  if (!user) {
    return (
      <div className="portal-enter space-y-7">
        <div className="portal-landing">
          <PortalHero title="ISM Portal" label="СЭЗИС · МЭДЭЭЛЛИЙН СИСТЕМ"
            summary="Хичээл, багш, хамт суралцах боломжууд нэг дор." action={{ href: "/courses", label: "Хичээл үзэх" }} />
          <ProductionLoginPanel />
        </div>
        <section aria-labelledby="explore-heading">
          <h2 id="explore-heading" className="mb-3 text-xl font-bold tracking-tight">Порталтай танилцах</h2>
          <PortalTiles items={[
            { href: "/courses", label: "Хичээлүүд", icon: "book" },
            { href: "/professors", label: "Багш нар", icon: "faculty" },
            { href: "/internships", label: "Дадлага", icon: "briefcase" },
          ]} />
        </section>
      </div>
    );
  }

  const [db, courses] = await Promise.all([readDb(), getCourses()]);
  const greeting = `Сайн байна уу, ${user.name}`;
  if (user.role === "professor") {
    const unreviewed = db.projects.filter((project) => project.reviews.length === 0);
    return (
      <div className="portal-enter space-y-6">
        <PortalHero title={greeting} label="БАГШИЙН САМБАР" action={{ href: "/projects", label: "Төслийн сан" }} />
        <PortalTiles items={[
          { href: "/projects", label: "Төсөл", value: db.projects.length, icon: "folders" },
          { href: "/projects", label: "Шүүмж хүлээж буй", value: unreviewed.length, icon: "inbox" },
          { href: "/courses", label: "Хичээл", value: courses.length, icon: "book" },
        ]} />
        <section>
          <PortalSectionHeading title="Шинэ төслүүд" href="/projects" />
          <ListContainer>
            {db.projects.slice(0, 6).map((project) => (
              <ListRow key={project.id} href="/projects">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="portal-glyph"><Icon name="folders" /></span>
                  <div className="min-w-0"><h3 className="font-semibold">{project.title}</h3>
                    <p className="text-xs text-(--muted)">{project.courseCode} · {project.authorName}</p></div>
                </div>
                <Tag>{project.reviews.length ? `${project.reviews.length} шүүмж` : "Хүлээгдэж буй"}</Tag>
              </ListRow>
            ))}
          </ListContainer>
        </section>
      </div>
    );
  }

  if (user.role === "buddy") {
    const ratings = await getBuddyRatings();
    const buddyId = user.mentorId ?? user.id;
    const requests = db.requests.filter((request) => request.toMentorId === buddyId);
    const rating = ratings[buddyId]?.avg ?? 4.5;
    return (
      <div className="portal-enter space-y-6">
        <PortalHero title={greeting} label="BUDDY САМБАР" action={{ href: "/requests", label: "Хүсэлтүүд" }} />
        <PortalTiles items={[
          { href: "/requests", label: "Шинэ хүсэлт", value: requests.filter((request) => request.status === "pending").length, icon: "inbox" },
          { href: "/requests", label: "Нийт хүсэлт", value: requests.length, icon: "chat" },
          { label: "Buddy үнэлгээ", value: `${rating}/5`, icon: "star" },
          { href: "/internships", label: "Боломжит дадлага", value: db.internships.filter((listing) => rating >= listing.minRating).length, icon: "briefcase" },
        ]} />
        <section>
          <PortalSectionHeading title="Ирсэн хүсэлтүүд" href="/requests" />
          {requests.length ? (
            <ListContainer>
              {requests.slice(0, 5).map((request) => (
                <ListRow key={request.id} href="/requests">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{request.fromName}</h3>
                    <p className="line-clamp-1 text-sm text-(--muted)">{request.courseCode} · {request.message}</p>
                  </div>
                  <Tag>{STATUS[request.status]}</Tag>
                </ListRow>
              ))}
            </ListContainer>
          ) : <p className="portal-panel p-5 text-sm text-(--muted)">Одоогоор хүсэлт алга.</p>}
        </section>
      </div>
    );
  }

  if (user.role === "admin") {
    return (
      <div className="portal-enter space-y-6">
        <PortalHero title="Админ хяналтын самбар" action={{ href: "/admin", label: "Самбар нээх" }} />
        <PortalTiles items={[
          { href: "/admin", label: "Buddy хүсэлт", value: db.users.filter((account) => account.buddyStatus === "pending").length, icon: "inbox" },
          { href: "/admin", label: "Хэрэглэгч", value: db.users.length, icon: "people" },
          { href: "/requests", label: "Нийт хүсэлт", value: db.requests.length, icon: "chat" },
          { href: "/projects", label: "Төсөл", value: db.projects.length, icon: "folders" },
        ]} />
      </div>
    );
  }

  const [professors, mentors, ratings] = await Promise.all([getProfessors(), getMentors(), getBuddyRatings()]);
  return (
    <div className="portal-enter space-y-7">
      <PortalHero title={greeting} label="ОЮУТНЫ САМБАР"
        action={{ href: "/match", label: "Хамт суралцах" }} />
      <PortalTiles items={[
        { href: "/courses", label: "Хичээл", value: courses.length, icon: "book" },
        { href: "/professors", label: "Багш", value: professors.length, icon: "faculty" },
        { href: "/requests", label: "Миний хүсэлт", value: db.requests.filter((request) => request.fromEmail === user.email).length, icon: "inbox" },
        { href: "/match", label: "Хамт суралцах", value: db.studyProfiles.length, icon: "people" },
      ]} />
      <section>
        <PortalSectionHeading title="Buddy оюутнууд" href="/mentors" />
        <div className="grid gap-3 xl:grid-cols-2">
          {rankMentors(mentors, ratings).slice(0, 2).map((mentor) => (
            <MentorCard key={mentor.id} mentor={mentor} courses={courses} rating={ratings[mentor.id]} />
          ))}
        </div>
      </section>
      <section>
        <PortalSectionHeading title="Үндсэн хичээлүүд" href="/courses" />
        <ListContainer>
          {courses.slice(0, 5).map((course) => (
            <ListRow key={course.id}>
              <Link className="portal-text-link" href={`/courses/${course.id}`}>
                <span className="font-mono text-xs text-(--muted)">{course.code}</span> {course.name}
              </Link>
              <span className="text-xs text-(--muted)">{course.credits} кр · {SEMESTER_LABEL[course.semester]}</span>
            </ListRow>
          ))}
        </ListContainer>
      </section>
    </div>
  );
}
