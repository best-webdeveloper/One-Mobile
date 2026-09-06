import {NextResponse, NextRequest } from "next/server";
import { db } from "@/lib/db";
import { cached, invalidate, invalidatePrefix } from "@/lib/server-cache";
import { isAdminRequest } from "@/lib/admin-auth";

const BROWSER_CACHE = "public, max-age=30, stale-while-revalidate=600";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const category = searchParams.get("category");
  const subBrand = searchParams.get("subBrand");
  const featured = searchParams.get("featured");
  // Default sort is "order" — honors admin drag-reorder AND the v0.2.3
  // DB flip. The DB was physically flipped so HOLLYLAND (newest) has
  // order=1 and appears first. New uploads get order=0 (Prisma default)
  // which sorts BEFORE order=1, so they automatically appear at the
  // very top of every list. Among same-order products, newest
  // createdAt sorts first.
  const sort = searchParams.get("sort") ?? "order";
  const limitParam = searchParams.get("limit");
  const maxPrice = searchParams.get("maxPrice");
  const minPrice = searchParams.get("minPrice");

  // Build a cache key from all the params so different filters get their
  // own cache slot. We hash on the raw query string for simplicity.
  const cacheKey = `products:${req.url.split("?")[1] ?? "all"}`;

  const payload = await cached(cacheKey, async () => {
    const where: Record<string, unknown> = {};
    if (category && category !== "all") where.category = category;
    if (subBrand && subBrand !== "all") where.subBrand = subBrand;
    if (featured === "true") where.featured = true;

    const priceFilter: Record<string, number> = {};
    if (minPrice) priceFilter.gte = Number(minPrice);
    if (maxPrice) priceFilter.lte = Number(maxPrice);
    if (Object.keys(priceFilter).length) where.price = priceFilter;

    if (q) {
      where.OR = [
        { name: { contains: q } },
        { brand: { contains: q } },
        { tags: { contains: q } },
        { description: { contains: q } },
        { features: { contains: q } },
        { category: { contains: q } },
        { subBrand: { contains: q } },
      ];
    }

    let orderBy: Record<string, "asc" | "desc">[] = [{ order: "asc" }, { createdAt: "desc" }];
    if (sort === "order") orderBy = [{ order: "asc" }, { createdAt: "desc" }];
    if (sort === "price-asc") orderBy = [{ price: "asc" }];
    if (sort === "price-desc") orderBy = [{ price: "desc" }];
    if (sort === "newest") orderBy = [{ createdAt: "desc" }];
    if (sort === "oldest") orderBy = [{ createdAt: "asc" }];

    const take = limitParam ? Number(limitParam) : undefined;
    const items = await db.product.findMany({
      where,
      orderBy,
      ...(take ? { take } : {}),
    });
    return { items };
  });

  const res = new Response(JSON.stringify(payload), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": BROWSER_CACHE,
      Vary: "Origin",
    },
  });
  return res;
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const item = await db.product.create({ data: body });
  // Any product write invalidates every cached product list AND the
  // hero-products cache so the Hero flanking cards refresh immediately.
  invalidatePrefix("products:");
  invalidate("bootstrap");
  invalidate("hero-products");
  const res = new Response(JSON.stringify(item), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  return res;
}
