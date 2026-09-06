import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { isAdminRequest } from "@/lib/admin-auth";

/**
 * POST /api/upload?pw=<admin-password>
 *
 * Uploads ONE image file (multipart/form-data, field name "file") and
 * returns { url } — the URL to store in the database / image fields.
 *
 * STORAGE — two modes, chosen automatically:
 *
 *   1. VERCEL (production):
 *      When BLOB_READ_WRITE_TOKEN is present (set automatically by Vercel
 *      when you create a Blob store in the Vercel dashboard → Storage),
 *      the file is stored in Vercel Blob and a permanent public CDN URL
 *      is returned (https://<store>.public.blob.vercel-storage.com/…).
 *      This is the only writable storage that works on serverless —
 *      the function filesystem is read-only.
 *
 *   2. LOCAL DEV (sandbox / self-hosted):
 *      Without the token, the file is written to public/uploads/ and
 *      served by the /uploads/[...path] route handler.
 *
 * PROCESSING:
 *   - Auth: admin password (?pw=, Bearer, or Basic) — enforced server-side.
 *   - Max size: 25 MB.
 *   - Allowed extensions: jpg, jpeg, png, webp, gif, avif.
 *   - Large rasters (>300 KB, not gif/avif) are transcoded to WebP with
 *     sharp to keep pages fast (a 6 MB PNG typically becomes ~1 MB WebP).
 *   - Filename: one-<timestamp>-<random-hex>.<ext> — collision-proof and
 *     immutable, so responses are cached forever.
 */

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"]);

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/** Extensions that can be transcoded by sharp into smaller WebP files. */
const TRANSCODABLE = new Set(["jpg", "jpeg", "png", "webp"]);

const WEBP_TRANSCODE_THRESHOLD = 300 * 1024; // bytes

function extOf(name: string, type: string): string {
  const fromName = name.includes(".")
    ? name.split(".").pop()!.toLowerCase()
    : "";
  if (fromName && ALLOWED_EXT.has(fromName)) return fromName;
  // Fall back to the mime type when the filename has no usable extension.
  const byMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };
  return byMime[type] ?? "";
}

export async function POST(req: NextRequest) {
  // ── 1. Auth (server-side admin password) ──────────────────────────
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── 2. Parse the multipart form ───────────────────────────────────
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form data — expected multipart/form-data with a 'file' field" },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing 'file' field" },
      { status: 400 },
    );
  }

  // ── 3. Validate extension + size ──────────────────────────────────
  const ext = extOf(file.name, file.type);
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported file type — allowed: JPG, PNG, WebP, GIF, AVIF" },
      { status: 415 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large — max ${Math.round(MAX_BYTES / (1024 * 1024))} MB` },
      { status: 413 },
    );
  }

  // ── 4. Read + (optionally) transcode to WebP ──────────────────────
  let buffer = Buffer.from(await file.arrayBuffer());
  let outExt = ext;
  let contentType = CONTENT_TYPES[ext];

  if (TRANSCODABLE.has(ext) && buffer.byteLength > WEBP_TRANSCODE_THRESHOLD) {
    try {
      const { default: sharp } = await import("sharp");
      const webp = await sharp(buffer).webp({ quality: 82 }).toBuffer();
      if (webp.byteLength > 0 && webp.byteLength < buffer.byteLength) {
        buffer = webp;
        outExt = "webp";
        contentType = "image/webp";
      }
    } catch {
      // sharp unavailable / transcode failed — keep the original bytes.
    }
  }

  // ── 5. Collision-proof filename ───────────────────────────────────
  const filename = `one-${Date.now()}-${randomBytes(6).toString("hex")}.${outExt}`;

  // ── 6a. Vercel Blob (production) ──────────────────────────────────
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`uploads/${filename}`, buffer, {
        access: "public",
        contentType,
        addRandomSuffix: false, // filename is already unique
      });
      return NextResponse.json({ url: blob.url, storage: "blob" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Blob upload failed";
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  // ── 6b. Local filesystem (dev) ────────────────────────────────────
  try {
    const uploadsDir = join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(join(uploadsDir, filename), buffer);
    return NextResponse.json({ url: `/uploads/${filename}`, storage: "local" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Write failed";
    return NextResponse.json(
      { error: `Local upload failed (${message}). On serverless, set up Vercel Blob (BLOB_READ_WRITE_TOKEN).` },
      { status: 500 },
    );
  }
}
