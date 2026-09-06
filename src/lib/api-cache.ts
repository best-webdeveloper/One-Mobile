import { NextResponse } from "next/server";
import { cached, invalidate } from "@/lib/server-cache";

/**
 * Browser cache headers applied to all read-only GET API responses.
 *
 * - `max-age=30`: browser reuses the response for 30s without revalidating.
 * - `stale-while-revalidate=600`: after max-age, the browser may serve a
 *   stale copy for up to 10 minutes while fetching a fresh one in the
 *   background. This keeps repeat navigations instant.
 *
 * Combined with the server-side in-memory cache, this gives us a two-tier
 * cache: server (30s) + browser (30s + 10min SWR).
 */
const BROWSER_CACHE = "public, max-age=30, stale-while-revalidate=600";

/** Wrap a GET handler: server-cache the result + attach browser cache headers.
 *
 * Usage in an API route:
 *   export const GET = cachedGet("products", async () => {
 *     const items = await db.product.findMany();
 *     return { items };
 *   });
 *
 * `key` is used verbatim as the cache key (so include any filter params
 * in the key if you want per-filter caching — see products route).
 */
export function cachedGet<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs?: number,
) {
  return async () => {
    const payload = await cached(key, fetcher, ttlMs);
    const res = NextResponse.json(payload);
    res.headers.set("Cache-Control", BROWSER_CACHE);
    // Allow the preview iframe to read the response (it is served from a
    // different origin in the sandbox).
    res.headers.set("Vary", "Origin");
    return res;
  };
}

/** Call after a write to bust the relevant cache entry, then return a JSON
 *  response. Keeps route handlers terse. */
export function bustAndRespond<T>(
  key: string,
  payload: T,
  status = 200,
): NextResponse<T> {
  invalidate(key);
  const res = NextResponse.json(payload, { status });
  // Tell the browser to never cache writes.
  res.headers.set("Cache-Control", "no-store");
  return res;
}
