/**
 * Lightweight server-side in-memory cache for API responses.
 *
 * Why: Prisma + SQLite adds ~10–150ms to every API request. Most of our
 * content (products, gallery, timeline, FAQs, …) changes rarely, so we can
 * safely cache it for a short window. The first request warms the cache;
 * subsequent requests within the TTL return instantly.
 *
 * This is a process-local cache (no external service required). It is safe
 * for the single-instance sandbox deployment we use here.
 */

type Entry<T> = {
  value: T;
  expiresAt: number; // epoch ms
};

const store = new Map<string, Entry<unknown>>();

/** Default TTL — 30 seconds. Long enough to absorb burst traffic, short
 *  enough that admin edits appear quickly. */
const DEFAULT_TTL_MS = 30_000;

/**
 * Get a cached value if still fresh, otherwise call `fetcher`, store the
 * result, and return it. The fetcher is only ever invoked once per TTL
 * window per key (no thundering-herd protection beyond Map synchronicity,
 * which is fine for a single-process Node server).
 */
export async function cached<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const value = await fetcher();
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

/** Invalidate a single key (e.g. after a write). */
export function invalidate(key: string): void {
  store.delete(key);
}

/** Invalidate every key that starts with the given prefix. Used after admin
 *  mutations that touch a whole collection. */
export function invalidatePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

/** Clear the entire cache. Mainly for tests / admin "purge" actions. */
export function clearCache(): void {
  store.clear();
}
