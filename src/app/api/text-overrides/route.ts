import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invalidate } from "@/lib/server-cache";

/**
 * /api/text-overrides  (v2 — UID-based, element-specific)
 *
 *   GET  → list all overrides (PUBLIC, no auth).
 *          Returns: { items: [{ uid, original, replacement, ts }] }
 *
 *   PUT  → save / update one override (AUTH required).
 *          Body: { uid: string, original: string, replacement: string }
 *          Keyed by uid (element path) so each ELEMENT INSTANCE is
 *          independent. Editing "Original" in the nav does NOT change
 *          "Original" in the hero — only the specific element whose
 *          uid matches.
 *
 *   DELETE (auth) → remove one override.
 *          Body: { uid: string }  OR  query: ?key=<uid>
 *
 *   DELETE ALL (auth) → remove every override.
 *          Query: ?all=1
 *
 * Auth (PUT/DELETE): same admin password as the rest of the app.
 */
const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ||
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
  "onemobile2026";
const CATEGORY = "text-override-v2"; // new category → old chained data ignored

function checkAuth(req: NextRequest): boolean {
  const url = new URL(req.url);
  const pwQuery = url.searchParams.get("pw");
  if (pwQuery === ADMIN_PASSWORD) return true;
  const auth = req.headers.get("authorization");
  if (auth) {
    const parts = auth.split(" ");
    if (parts.length === 2) {
      const value = parts[1];
      if (parts[0].toLowerCase() === "bearer" && value === ADMIN_PASSWORD) return true;
      if (parts[0].toLowerCase() === "basic") {
        try {
          const decoded = Buffer.from(value, "base64").toString("utf-8");
          const [, pass] = decoded.split(":");
          if (pass === ADMIN_PASSWORD) return true;
        } catch {
          /* ignore */
        }
      }
    }
  }
  return false;
}

type OverrideRow = {
  uid: string;
  original: string;
  replacement: string;
  ts: number;
};

// ─── GET (public) ────────────────────────────────────────────────────
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.siteSetting.findMany({ where: { category: CATEGORY } });
    const items: OverrideRow[] = [];
    for (const r of rows) {
      try {
        const parsed = JSON.parse(r.value) as Partial<OverrideRow>;
        if (parsed.uid && typeof parsed.replacement === "string") {
          items.push({
            uid: parsed.uid,
            original: parsed.original ?? "",
            replacement: parsed.replacement,
            ts: parsed.ts ?? 0,
          });
        }
      } catch {
        /* skip malformed */
      }
    }
    return NextResponse.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load overrides";
    return NextResponse.json({ error: message, items: [] }, { status: 500 });
  }
}

// ─── PUT (auth) — save / update one override by uid ──────────────────
export async function PUT(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const uid = String(body.uid ?? "").trim();
    const original = String(body.original ?? "").trim();
    const replacement = String(body.replacement ?? "").trim();
    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }
    const ts = Date.now();
    const key = "uid:" + uid;
    const value = JSON.stringify({ uid, original, replacement, ts } satisfies OverrideRow);

    // upsert by key (uid)
    const existing = await db.siteSetting.findUnique({ where: { key } });
    if (existing) {
      await db.siteSetting.update({ where: { key }, data: { value } });
      invalidate("text-overrides");
      return NextResponse.json({ ok: true, uid, updated: true });
    }
    await db.siteSetting.create({ data: { key, value, category: CATEGORY } });
    invalidate("text-overrides");
    return NextResponse.json({ ok: true, uid, created: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save override";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── DELETE (auth) — remove one or all overrides ──────────────────────
export async function DELETE(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const url = new URL(req.url);

    // ?all=1 → delete every override (clean slate)
    if (url.searchParams.get("all") === "1") {
      await db.siteSetting.deleteMany({ where: { category: CATEGORY } });
      invalidate("text-overrides");
      return NextResponse.json({ ok: true, deleted: "all" });
    }

    // Otherwise: delete by uid (from query ?key= or body { uid })
    let key = url.searchParams.get("key");
    if (!key && req.headers.get("content-type")?.includes("application/json")) {
      const body = await req.json();
      if (typeof body.uid === "string") key = "uid:" + body.uid.trim();
    }
    if (!key) {
      return NextResponse.json({ error: "uid or ?all=1 is required" }, { status: 400 });
    }
    try {
      await db.siteSetting.delete({ where: { key } });
    } catch {
      /* not found — fine */
    }
    invalidate("text-overrides");
    return NextResponse.json({ ok: true, key });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete override";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
