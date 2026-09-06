import { NextRequest } from "next/server";
import { gzipSync } from "zlib";
import { db } from "@/lib/db";
import { cached } from "@/lib/server-cache";

/**
 * Unified bootstrap endpoint.
 *
 * Returns ALL data the homepage needs in a single response. This replaces
 * the previous pattern of 10 parallel client-side `fetch()` calls — each of
 * which incurred its own network round-trip, Prisma client warmup, and HTTP
 * header overhead. By consolidating into one server-side call we:
 *
 *   1. Cut ~9 round-trips of latency (the dominant cost on slow links).
 *   2. Let the server fan out the Prisma queries in parallel — much faster
 *      than the browser could, because the server is in the same process
 *      as the DB client (no socket setup per query).
 *   3. Cache the whole payload in memory for 30s, so the second visitor
 *      (or the same visitor on a re-navigation) gets an instant response.
 *   4. Gzip the JSON payload — dev mode does not auto-compress, so a
 *      1.4 MB response becomes ~150 KB on the wire.
 *   5. Only sends a curated subset of products (featured + first 60). The
 *      full catalog is fetched on-demand by the browse overlay / search
 *      palette when the user actually opens them.
 *
 * The response also carries a 30s browser-cache + 10min SWR directive, so
 * the client doesn't even have to ask again on back/forward navigation.
 */

const CACHE_KEY = "bootstrap";

async function fetchBootstrap() {
  // Fan out every query in parallel — Prisma + SQLite handles this well,
  // and we avoid the sequential `await` penalty.
  //
  // Products: ordered by `order ASC, createdAt DESC`. The DB was
  // physically flipped in v0.2.3 so HOLLYLAND (newest) has order=1 and
  // appears first on the public site. New uploads get order=0 (Prisma
  // default) which sorts BEFORE order=1, so they automatically appear
  // at the very top. Among same-order products, newest createdAt first.
  // We also pull featured items separately so the marquee can showcase
  // them even if they aren't in the recent 60.
  const [
    featuredProducts,
    recentProducts,
    videos,
    gallery,
    infoCards,
    timeline,
    offers,
    branches,
    subBrands,
    faqs,
    testimonials,
  ] = await Promise.all([
    db.product.findMany({
      where: { featured: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      // Include the full text fields (description, features, gallery) and
      // the per-product contact overrides (phone, telegram) so that every
      // product rendered on the home page — the hero flanking cards, the
      // marquee rows, "You might like", "Recently viewed", etc. — carries
      // its real description and contact info when its quick-view opens.
      // Previously these were stripped to shrink the payload, which made
      // every home-page product show "Full description coming soon." in
      // the quick view instead of its actual description. Gzip still keeps
      // the wire size small.
      select: {
        id: true,
        name: true,
        brand: true,
        category: true,
        subBrand: true,
        price: true,
        oldPrice: true,
        currency: true,
        description: true,
        features: true,
        image: true,
        gallery: true,
        inStock: true,
        featured: true,
        tags: true,
        sku: true,
        rating: true,
        warranty: true,
        condition: true,
        color: true,
        storage: true,
        ram: true,
        phone: true,
        telegram: true,
        order: true,
        createdAt: true,
      },
    }),
    db.product.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      take: 60,
      select: {
        id: true,
        name: true,
        brand: true,
        category: true,
        subBrand: true,
        price: true,
        oldPrice: true,
        currency: true,
        description: true,
        features: true,
        image: true,
        gallery: true,
        inStock: true,
        featured: true,
        tags: true,
        sku: true,
        rating: true,
        warranty: true,
        condition: true,
        color: true,
        storage: true,
        ram: true,
        phone: true,
        telegram: true,
        order: true,
        createdAt: true,
      },
    }),
    db.video.findMany({
      where: { active: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    }),
    db.galleryImage.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] }),
    db.infoCard.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.timeline.findMany({ orderBy: { order: "asc" } }),
    db.offer.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.branch.findMany({ orderBy: { order: "asc" } }),
    db.subBrand.findMany({ orderBy: { order: "asc" } }),
    db.faq.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.testimonial.findMany({ orderBy: { order: "asc" } }),
  ]);

  // Merge recent + featured, de-duplicating by id. Recent products appear
  // FIRST (newest uploads at the top — matching the public product list),
  // then any featured items that aren't already in the recent 60.
  const seen = new Set<string>(recentProducts.map((p) => p.id));
  const products = [
    ...recentProducts,
    ...featuredProducts.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    }),
  ];

  return {
    products,
    videos,
    gallery,
    infoCards,
    timeline,
    offers,
    branches,
    subBrands,
    faqs,
    testimonials,
  };
}

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const payload = await cached(CACHE_KEY, fetchBootstrap, 30_000);

  // Dev mode does not gzip automatically. Detect gzip support and compress
  // manually — turns a ~1.4 MB JSON into ~150 KB on the wire. Browsers
  // transparently decompress the response, so the client code is unchanged.
  const acceptEncoding = req.headers.get("accept-encoding") || "";
  const supportsGzip = acceptEncoding.includes("gzip");
  const body = JSON.stringify(payload);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    // Two-tier cache: server (30s) + browser (30s, then SWR up to 10min).
    "Cache-Control": "public, max-age=30, stale-while-revalidate=600",
    Vary: "Origin",
  };

  if (supportsGzip) {
    headers["Content-Encoding"] = "gzip";
    return new Response(gzipSync(body), { headers });
  }

  return new Response(body, { headers });
}
