import {NextResponse, NextRequest } from "next/server";
import { db } from "@/lib/db";
import { cached, invalidatePrefix } from "@/lib/server-cache";
import { isAdminRequest } from "@/lib/admin-auth";

const BROWSER_CACHE = "public, max-age=30, stale-while-revalidate=600";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const cacheKey = `info-cards:${req.url.split("?")[1] ?? "all"}`;

  const payload = await cached(cacheKey, async () => {
    const where: Record<string, unknown> = { active: true };
    if (type && type !== "all") where.type = type;
    const items = await db.infoCard.findMany({
      where,
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
    return { items };
  });

  return new Response(JSON.stringify(payload), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": BROWSER_CACHE,
      Vary: "Origin",
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const item = await db.infoCard.create({ data: body });
  invalidatePrefix("info-cards:");
  invalidate("bootstrap");
  return new Response(JSON.stringify(item), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
