import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cached } from "@/lib/server-cache";

/**
 * GET /api/contact-links
 *
 * Public feed for the floating ContactDock card (bottom-right button).
 * Returns every ACTIVE contact entry ordered by `order` — phones,
 * the store location, social media, email… Each entry carries an `href`
 * the client navigates to (tel:, mailto:, https://, maps).
 *
 * Managed from the admin panel (Contact Links entity) — the owner can
 * add more and more entries; the dock's typography auto-scales to fit.
 */

const CACHE_KEY = "contact-links";

async function fetchLinks() {
  const items = await db.contactLink.findMany({
    where: { active: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return items;
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await cached(CACHE_KEY, fetchLinks, 30_000);
    return NextResponse.json(
      { items },
      { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=300" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load contact links";
    return NextResponse.json({ error: message, items: [] }, { status: 500 });
  }
}
