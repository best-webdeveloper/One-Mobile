import { NextRequest } from "next/server";

/**
 * Shared server-side admin password check.
 *
 * Accepts any of:
 *   - ?pw=<password> query param
 *   - Authorization: Bearer <password>
 *   - Authorization: Basic <base64 user:password> (password part checked)
 *
 * Used by every write route (admin CRUD, per-entity POSTs, uploads,
 * text overrides, slidy cards) so the admin password is enforced on the
 * server, not only in the client UI.
 */
// Server-side password resolution order:
//   1. ADMIN_PASSWORD              (server-only env var — Vercel)
//   2. NEXT_PUBLIC_ADMIN_PASSWORD  (shared client/server env var — UI gate
//                                   + API auth; set this one on Vercel)
//   3. "onemobile2026"             (development default)
const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ||
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
  "onemobile2026";

export function isAdminRequest(req: NextRequest): boolean {
  const pwQuery = new URL(req.url).searchParams.get("pw");
  if (pwQuery === ADMIN_PASSWORD) return true;
  const auth = req.headers.get("authorization");
  if (auth) {
    const parts = auth.split(" ");
    if (parts.length === 2) {
      const value = parts[1];
      if (parts[0].toLowerCase() === "bearer" && value === ADMIN_PASSWORD) {
        return true;
      }
      if (parts[0].toLowerCase() === "basic") {
        try {
          const decoded = Buffer.from(value, "base64").toString("utf-8");
          const [, pass] = decoded.split(":");
          if (pass === ADMIN_PASSWORD) return true;
        } catch {
          /* ignore malformed base64 */
        }
      }
    }
  }
  return false;
}
