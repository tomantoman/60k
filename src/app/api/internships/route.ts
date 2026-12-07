import { getSessionFromCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { getBuddyRatings, readDb, writeDb } from "@/lib/db";

export async function GET() {
  const [db, ratings, user] = await Promise.all([readDb(), getBuddyRatings(), getSessionFromCookie()]);
  return NextResponse.json({
    internships: db.internships.map((listing) => ({
      ...listing,
      applicants: user && listing.applicants.includes(user.email) ? [user.email] : [],
    })),
    ratings,
  });
}

export async function POST(req: Request) {
  const user = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү." }, { status: 401 });
  const body = (await req.json()) as {
    internshipId?: string;
  };

  if (!body.internshipId) {
    return NextResponse.json({ error: "Мэдээлэл дутуу байна." }, { status: 400 });
  }
  if (user.role !== "buddy" || user.buddyStatus !== "approved") {
    return NextResponse.json({ error: "Дадлагад зөвхөн баталгаажсан Buddy оюутнууд хүсэлт илгээх боломжтой." }, { status: 403 });
  }

  const [db, ratings] = await Promise.all([readDb(), getBuddyRatings()]);
  const idx = db.internships.findIndex((i) => i.id === body.internshipId);
  if (idx === -1) {
    return NextResponse.json({ error: "Дадлага олдсонгүй." }, { status: 404 });
  }

  const myRating = ratings[user.mentorId ?? user.id]?.avg ?? 4.5;
  if (myRating < db.internships[idx].minRating) {
    return NextResponse.json(
      { error: `Энэ дадлагад ${db.internships[idx].minRating}+ үнэлгээ шаардлагатай (таны үнэлгээ: ${myRating}).` },
      { status: 400 }
    );
  }

  const email = user.email;
  if (!db.internships[idx].applicants.includes(email)) {
    db.internships[idx].applicants.push(email);
    await writeDb(db);
  }

  return NextResponse.json({ internship: { ...db.internships[idx], applicants: [email] } });
}
