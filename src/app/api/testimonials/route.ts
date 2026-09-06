import { db } from "@/lib/db";
import { cachedGet, bustAndRespond } from "@/lib/api-cache";
import {NextResponse, NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";

export const GET = cachedGet("testimonials", async () => ({
  items: await db.testimonial.findMany({ orderBy: { order: "asc" } }),
}));

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const item = await db.testimonial.create({ data: body });
  return bustAndRespond("testimonials", item);
}
