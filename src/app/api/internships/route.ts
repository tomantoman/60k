import { NextResponse } from "next/server";
import { getBuddyRatings, readDb, writeDb } from "@/lib/db";

export async function GET() {
  const [db, ratings] = await Promise.all([readDb(), getBuddyRatings()]);
  return NextResponse.json({ internships: db.internships, ratings });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    internshipId?: string;
    userEmail?: string;
    userRole?: string;
    mentorId?: string;
  };

  if (!body.internshipId || !body.userEmail) {
    return NextResponse.json({ error: "Мэдээлэл дутуу байна." }, { status: 400 });
  }
  if (body.userRole !== "buddy") {
    return NextResponse.json({ error: "Дадлагад зөвхөн баталгаажсан Buddy оюутнууд хүсэлт илгээх боломжтой." }, { status: 403 });
  }

  const [db, ratings] = await Promise.all([readDb(), getBuddyRatings()]);
  const idx = db.internships.findIndex((i) => i.id === body.internshipId);
  if (idx === -1) {
    return NextResponse.json({ error: "Дадлага олдсонгүй." }, { status: 404 });
  }

  const myRating = body.mentorId && ratings[body.mentorId] ? ratings[body.mentorId].avg : 4.5;
  if (myRating < db.internships[idx].minRating) {
    return NextResponse.json(
      { error: `Энэ дадлагад ${db.internships[idx].minRating}+ үнэлгээ шаардлагатай (таны үнэлгээ: ${myRating}).` },
      { status: 400 }
    );
  }

  const email = body.userEmail.toLowerCase();
  if (!db.internships[idx].applicants.includes(email)) {
    db.internships[idx].applicants.push(email);
    await writeDb(db);
  }

  return NextResponse.json({ internship: db.internships[idx] });
}
