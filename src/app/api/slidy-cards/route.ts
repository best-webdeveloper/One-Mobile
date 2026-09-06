import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invalidate } from "@/lib/server-cache";

/**
 * /api/slidy-cards — persistence for the Explore tab's custom cards.
 *
 * The SlidySection (mobile Explore tab) builds its card deck from
 * products + offers, but the owner can also add free-form "custom"
 * cards. Those live here — one SiteSetting row per card (category
 * "slidy-card", key = card id, value = JSON payload).
 *
 *   GET              → { items: SlidyCardJson[] }   (public)
 *   PUT  (auth)      → upsert one card by key       body: { card }
 *   DELETE (auth)    → remove one card by key       query: ?key=<id>
 *                      or remove all:               query: ?all=1
 *
 * Product-card and offer-card edits are persisted directly to
 * /api/admin/products and /api/admin/offers by the client — this route
 * only carries the custom cards.
 */

const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ||
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
  "onemobile2026";
const CATEGORY = "slidy-card";

export const dynamic = "force-dynamic";

export type SlidyCardJson = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl?: string;
  textureKey: string;
  insertAfter?: string | null;
};

function checkAuth(req: NextRequest): boolean {
  const pwQuery = new URL(req.url).searchParams.get("pw");
  if (pwQuery === ADMIN_PASSWORD) return true;
  const auth = req.headers.get("authorization");
  if (auth && auth.startsWith("Bearer ") && auth.slice(7) === ADMIN_PASSWORD) {
    return true;
  }
  return false;
}

export async function GET() {
  try {
    const rows = await db.siteSetting.findMany({
      where: { category: CATEGORY },
    });
    const items: SlidyCardJson[] = [];
    for (const r of rows) {
      try {
        const parsed = JSON.parse(r.value) as SlidyCardJson;
        if (parsed && typeof parsed.id === "string") {
          items.push({
            id: parsed.id,
            name: parsed.name ?? "",
            tagline: parsed.tagline ?? "",
            description: parsed.description ?? "",
            imageUrl: parsed.imageUrl,
            textureKey: parsed.textureKey ?? "carbon",
            insertAfter: parsed.insertAfter ?? null,
          });
        }
      } catch {
        /* skip malformed */
      }
    }
    return NextResponse.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load cards";
    return NextResponse.json({ error: message, items: [] }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { card?: SlidyCardJson };
    const card = body.card;
    if (!card || typeof card.id !== "string" || !card.id.trim()) {
      return NextResponse.json({ error: "card.id is required" }, { status: 400 });
    }
    const key = card.id;
    const value = JSON.stringify({
      id: card.id,
      name: card.name ?? "",
      tagline: card.tagline ?? "",
      description: card.description ?? "",
      imageUrl: card.imageUrl,
      textureKey: card.textureKey ?? "carbon",
      insertAfter: card.insertAfter ?? null,
    } satisfies SlidyCardJson);

    await db.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value, category: CATEGORY },
    });
    invalidate("slidy-cards");
    return NextResponse.json({ ok: true, id: card.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save card";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const url = new URL(req.url);
    if (url.searchParams.get("all") === "1") {
      await db.siteSetting.deleteMany({ where: { category: CATEGORY } });
      invalidate("slidy-cards");
      return NextResponse.json({ ok: true, deleted: "all" });
    }
    const key = url.searchParams.get("key");
    if (!key) {
      return NextResponse.json({ error: "key or ?all=1 is required" }, { status: 400 });
    }
    try {
      await db.siteSetting.delete({ where: { key } });
    } catch {
      /* not found — fine */
    }
    invalidate("slidy-cards");
    return NextResponse.json({ ok: true, key });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete card";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
