import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invalidate, invalidatePrefix } from "@/lib/server-cache";

/**
 * Dynamic CRUD endpoint for the ONE Mobile admin panel.
 *
 * Path: /api/admin/[entity]?pw=<admin-password>
 *   - GET    → list all records (public — same data as /api/bootstrap)
 *   - POST   → create a record (auth: pw query / Bearer / Basic)
 *   - PUT    → update a record (needs `id` in body) (auth)
 *               Special: if body contains `{ reorder: [{id, order}, ...] }`,
 *               performs a bulk reorder in a single round-trip.
 *   - DELETE → remove a record (needs `id` in body or query) (auth)
 *
 * The `[entity]` segment is validated against a strict whitelist that maps
 * the public slug to the corresponding Prisma model delegate.
 *
 * Write auth: the admin password is checked server-side on POST/PUT/DELETE
 * (same checkAuth pattern as /api/text-overrides — accepts ?pw= query,
 * Bearer or Basic header). Read stays public since it mirrors the public
 * bootstrap payload.
 */

const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ||
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
  "onemobile2026";

function checkAuth(req: NextRequest): boolean {
  const pwQuery = new URL(req.url).searchParams.get("pw");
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

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

type Delegate = {
  findMany: (args?: { orderBy?: unknown }) => Promise<unknown[]>;
  create: (args: { data: Record<string, unknown> }) => Promise<unknown>;
  update: (args: { where: { id: string }; data: Record<string, unknown> }) => Promise<unknown>;
  delete: (args: { where: { id: string } }) => Promise<unknown>;
};

// Map of URL slugs → Prisma delegates. Whitelisting prevents arbitrary access.
const ENTITY_MAP: Record<string, keyof typeof db> = {
  products: "product",
  videos: "video",
  gallery: "galleryImage",
  timeline: "timeline",
  offers: "offer",
  branches: "branch",
  "sub-brands": "subBrand",
  faqs: "faq",
  testimonials: "testimonial",
  "info-cards": "infoCard",
  settings: "siteSetting",
  subscribers: "subscriber",
  "chat-messages": "chatMessage",
  "contact-links": "contactLink",
};

// Slugs that carry the public site's cache and must be invalidated on write.
const CACHE_KEYS: Record<string, string[]> = {
  // products writes must also bust "hero-products" so the Hero flanking
  // cards refresh immediately after an edit (e.g. price change).
  products: ["products:", "bootstrap", "hero-products"],
  videos: ["videos:", "bootstrap"],
  gallery: ["gallery:", "bootstrap"],
  timeline: ["timeline", "bootstrap"],
  offers: ["offers", "bootstrap"],
  branches: ["branches", "bootstrap"],
  "sub-brands": ["sub-brands", "bootstrap"],
  faqs: ["faqs", "bootstrap"],
  testimonials: ["testimonials", "bootstrap"],
  "info-cards": ["info-cards:", "bootstrap"],
  settings: [],
  subscribers: [],
  "chat-messages": [],
  "contact-links": ["contact-links"],
};

function bust(entity: string) {
  const keys = CACHE_KEYS[entity] ?? [];
  for (const k of keys) {
    if (k.endsWith(":")) invalidatePrefix(k);
    else invalidate(k);
  }
}

function getDelegate(entity: string): Delegate | null {
  const key = ENTITY_MAP[entity];
  if (!key) return null;
  const delegate = (db as unknown as Record<string, Delegate>)[key];
  return delegate ?? null;
}

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  const { entity } = await params;
  const delegate = getDelegate(entity);
  if (!delegate) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }
  // Admin GET returns ALL records.
  // - Products: ordered by `order ASC, createdAt DESC`. The DB was
  //   physically flipped in v0.2.3 so HOLLYLAND (newest) has order=1
  //   and Samsung A2Core (oldest) has order=757. New uploads get
  //   order=0 (Prisma default) which sorts BEFORE order=1, so they
  //   automatically appear at the very top. Among products with the
  //   same order (e.g. multiple new uploads at order=0), the newest
  //   createdAt sorts first.
  // - Settings: alphabetical by category.
  // - Everything else: by manual `order` field (admins can drag-reorder).
  const isSettings = entity === "settings";
  const isProducts = entity === "products";
  try {
    let items: unknown[];
    if (isSettings) {
      items = await delegate.findMany({ orderBy: { category: "asc" } });
    } else if (isProducts) {
      // Order-first, newest-second. New uploads (order=0) appear at
      // the very top; among same-order products, newest createdAt first.
      items = await (delegate as unknown as {
        findMany: (args: { orderBy: Record<string, "asc" | "desc">[] }) => Promise<unknown[]>;
      }).findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
    } else {
      items = await delegate.findMany({ orderBy: { order: "asc" } });
    }
    return NextResponse.json({ items });
  } catch {
    // Fallback: no ordering
    const items = await delegate.findMany();
    return NextResponse.json({ items });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  const { entity } = await params;
  if (!checkAuth(req)) return unauthorized();
  const delegate = getDelegate(entity);
  if (!delegate) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }
  try {
    const body = await req.json();
    // Strip id/createdAt/updatedAt — these are server-managed.
    const { id, createdAt, updatedAt, ...data } = body as Record<string, unknown>;
    void id;
    void createdAt;
    void updatedAt;
    const item = await delegate.create({ data });
    bust(entity);
    return NextResponse.json(item);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  const { entity } = await params;
  if (!checkAuth(req)) return unauthorized();
  const delegate = getDelegate(entity);
  if (!delegate) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }
  try {
    const body = await req.json();

    // ── Bulk reorder shortcut ───────────────────────────────────────
    // Body shape: { reorder: [{ id, order }, { id, order }, ...] }
    // Writes every `order` field in parallel. Lets the admin drag a whole
    // list and save in a single request instead of N round-trips.
    if (Array.isArray((body as Record<string, unknown>).reorder)) {
      const ops = (body as { reorder: { id: string; order: number }[] }).reorder;
      await Promise.all(
        ops.map((op) =>
          delegate.update({ where: { id: op.id }, data: { order: op.order } }),
        ),
      );
      bust(entity);
      return NextResponse.json({ ok: true, updated: ops.length });
    }

    const { id, createdAt, updatedAt, ...data } = body as Record<string, unknown>;
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    void createdAt;
    void updatedAt;
    const item = await delegate.update({ where: { id }, data });
    bust(entity);
    return NextResponse.json(item);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  const { entity } = await params;
  if (!checkAuth(req)) return unauthorized();
  const delegate = getDelegate(entity);
  if (!delegate) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }
  try {
    // id may come from the URL query or from the JSON body.
    const url = new URL(req.url);
    const idFromQuery = url.searchParams.get("id");
    let id = idFromQuery;
    if (!id && req.headers.get("content-type")?.includes("application/json")) {
      try {
        const body = await req.json();
        if (typeof body?.id === "string") id = body.id;
      } catch {
        /* ignore body parse errors */
      }
    }
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    await delegate.delete({ where: { id } });
    bust(entity);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
