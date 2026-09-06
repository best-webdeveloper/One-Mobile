import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { cached, invalidate } from "@/lib/server-cache";

/**
 * Fast hero-products endpoint.
 *
 * Returns the top ~12 premium products (by price) with a MINIMAL field
 * set — just enough for the Hero's two flanking cards (id, name, image,
 * price, oldPrice, subBrand, currency, inStock).
 *
 * Why this exists separately from /api/bootstrap:
 *   The bootstrap endpoint returns ~60+ products WITH every text field
 *   (description, features, gallery, etc.). For 757 products that's a
 *   ~1.4 MB JSON payload (gzipped to ~150 KB) — fine for the rest of
 *   the page, but the Hero's two flanking cards shouldn't have to wait
 *   for that whole response before they can render. This endpoint
 *   returns ~12 products * minimal fields, so the Hero can render its
 *   two flanking cards almost instantly on first paint.
 *
 * Cache:
 *   - Server: 30s in-memory cache (key="hero-products").
 *   - Browser: 30s + 10min SWR.
 *   - Busted by /api/admin/products PUT (see bust() in admin route —
 *     "hero-products" is in CACHE_KEYS["products"]).
 */

export const dynamic = "force-dynamic";

export const CACHE_KEY = "hero-products";
const BROWSER_CACHE = "public, max-age=30, stale-while-revalidate=600";

async function fetchHeroProducts() {
  // Pick the top 12 most expensive in-stock products that have an image.
  // Sorted by price DESC so the Hero flanks the most premium items.
  const items = await db.product.findMany({
    where: {
      image: { not: null },
      inStock: true,
    },
    orderBy: [{ price: "desc" }],
    take: 12,
    select: {
      id: true,
      name: true,
      image: true,
      price: true,
      oldPrice: true,
      currency: true,
      subBrand: true,
      inStock: true,
      order: true,
    },
  });
  return { items };
}

export async function GET(_req: NextRequest) {
  const payload = await cached(CACHE_KEY, fetchHeroProducts, 30_000);
  return new Response(JSON.stringify(payload), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": BROWSER_CACHE,
      Vary: "Origin",
    },
  });
}

/** Allow other routes (e.g. /api/admin/products PUT) to bust this cache. */
export function bustHeroProducts() {
  invalidate(CACHE_KEY);
}
