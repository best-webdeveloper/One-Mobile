import { db } from "@/lib/db";
import { cachedGet, bustAndRespond } from "@/lib/api-cache";
import {NextResponse, NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";

export const GET = cachedGet("offers", async () => ({
  items: await db.offer.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  }),
}));

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const item = await db.offer.create({ data: body });
  return bustAndRespond("offers", item);
}
