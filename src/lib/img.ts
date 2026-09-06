/**
 * Image URL helper.
 *
 * Routes external image URLs through our /api/img proxy, which:
 *   1. Fetches the image server-side (fast Vercel→GitHub edge, no CORS)
 *   2. Caches the bytes to public/uploads/.cache/ (filesystem cache)
 *   3. Serves from cache on subsequent requests (~5ms vs 350ms)
 *   4. Sets 1-year immutable browser cache headers
 *
 * Usage:
 *   import { imgUrl } from "@/lib/img";
 *   <img src={imgUrl(product.image)} />
 *
 * Local / already-relative URLs pass through unchanged (no proxy needed).
 * null/undefined → empty string (caller should handle the missing case).
 */

const PROXY_ROUTE = "/api/img";

// Hosts that are slow or benefit from caching → route through the proxy.
// Anything else (localhost, /uploads/..., Vercel Blob) is already fast
// and passes through unchanged.
const PROXIED_HOSTS = new Set([
  "raw.githubusercontent.com",
  "images.unsplash.com",
  "scontent.cdninstagram.com",
  "scontent-iad3-1.cdninstagram.com",
  "i.ytimg.com",
  "img.youtube.com",
  "pbs.twimg.com",
  "lh3.googleusercontent.com",
  "firebasestorage.googleapis.com",
]);

/**
 * Returns a proxy URL for external images, or the original URL for
 * already-fast/local URLs.
 *
 *   imgUrl("https://raw.githubusercontent.com/.../photo.jpg")
 *   → "/api/img?url=https%3A%2F%2Fraw.githubusercontent.com%2F...%2Fphoto.jpg"
 *
 *   imgUrl("/uploads/hey-123.jpg")
 *   → "/uploads/hey-123.jpg"  (already local — no proxy needed)
 *
 *   imgUrl(null)
 *   → ""  (caller handles the missing case)
 */
export function imgUrl(url: string | null | undefined): string {
  if (!url) return "";

  // Relative URLs (e.g. /uploads/...) are already local → no proxy.
  if (url.startsWith("/")) return url;

  // Parse to check the host.
  try {
    const u = new URL(url);
    if (PROXIED_HOSTS.has(u.hostname)) {
      // Route through our caching proxy.
      return `${PROXY_ROUTE}?url=${encodeURIComponent(url)}`;
    }
    // Other hosts (Vercel Blob, etc.) are already fast → pass through.
    return url;
  } catch {
    // Not a valid URL — return as-is (might be a data: URI or similar).
    return url;
  }
}
