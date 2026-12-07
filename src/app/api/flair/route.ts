// Public: everyone's avatar rewards (hat, ring, badges), keyed by display name.
import { NextResponse } from "next/server";
import { computeFlair } from "@/lib/flair";

export async function GET() {
  return NextResponse.json({ flair: await computeFlair() });
}
