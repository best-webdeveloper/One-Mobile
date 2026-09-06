import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { isAdminRequest } from "@/lib/admin-auth";

/**
 * POST /api/upload?pw=<admin-password>   — upload an image
 * GET  /api/upload?pw=<admin-password>   — storage status (used by the admin
 *                                          panel badge / upload warnings)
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
 *      the function filesystem is READ-ONLY (EROFS).
 *
 *   2. LOCAL DEV (sandbox / self-hosted):
 *      Without the token, the file is written to public/uploads/ and
 *      served by the /uploads/[...path] route handler. If the disk turns
 *      out to be read-only (e.g. deployed on serverless WITHOUT the Blob
 *      token), the API refuses with 503 + a step-by-step fix instead of
 *      a cryptic EROFS crash — and the admin panel shows the same hint
 *      BEFORE you try to upload.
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

/** Blob token (trimmed — Vercel never sets it empty, but belts & braces). */
function blobToken(): string | undefined {
  const t = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return t ? t : undefined;
}

/** True when running on a serverless platform with a read-only filesystem. */
function isServerless(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

/** Step-by-step fix shown whenever uploads can't be persisted. */
const BLOB_FIX =
  "Vercel Blob is not connected, so uploads have nowhere to be saved. " +
  "Fix (≈1 min): Vercel Dashboard → your project → Storage → Create Database → Blob → " +
  "connect it to this project (that sets BLOB_READ_WRITE_TOKEN automatically) → Redeploy. " +
  "Meanwhile, paste an image URL instead of uploading a file.";

/** Error body used whenever the local disk is not an option. */
function blobNotConfigured(cause?: string) {
  return NextResponse.json(
    {
      error:
        "Upload failed — the server's filesystem is read-only (serverless)" +
        (cause ? ` [${cause}]` : "") +
        ". " +
        BLOB_FIX,
      code: "BLOB_NOT_CONFIGURED",
      fix: BLOB_FIX,
    },
    { status: 503 },
  );
}

// ── Local-disk writability probe (cached 30 s) ──────────────────────
// One tiny write+delete in public/uploads answers "can we save files here?"
// with certainty — EROFS/EACCES show up exactly like a real upload would.
let writableCache: { at: number; value: boolean } | null = null;
const WRITABLE_CACHE_MS = 30_000;

async function isLocalWritable(): Promise<boolean> {
  if (writableCache && Date.now() - writableCache.at < WRITABLE_CACHE_MS) {
    return writableCache.value;
  }
  let value = false;
  try {
    const dir = join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const probe = join(dir, `.probe-${Date.now()}-${randomBytes(3).toString("hex")}`);
    await writeFile(probe, Buffer.alloc(0));
    await unlink(probe).catch(() => {});
    value = true;
  } catch {
    value = false;
  }
  writableCache = { at: Date.now(), value };
  return value;
}

// ── GET: storage status (admin only) ────────────────────────────────
// Powers the badge in the admin console header and the warning under
// image upload fields, so problems surface BEFORE the first upload.
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (blobToken()) {
    return NextResponse.json({
      storage: "blob",
      writable: true,
      serverless: isServerless(),
      fix: null,
    });
  }
  const writable = await isLocalWritable();
  return NextResponse.json({
    storage: "local",
    writable,
    serverless: isServerless(),
    fix: writable ? null : BLOB_FIX,
  });
}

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
  if (blobToken()) {
    try {
      const blob = await put(`uploads/${filename}`, buffer, {
        access: "public",
        contentType,
        addRandomSuffix: false, // filename is already unique
      });
      return NextResponse.json({ url: blob.url, storage: "blob" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Blob upload failed";
      return NextResponse.json(
        { error: `Vercel Blob upload failed: ${message}`, code: "BLOB_UPLOAD_FAILED" },
        { status: 502 },
      );
    }
  }

  // ── 6b. Local filesystem (dev / self-hosted) ──────────────────────
  // On serverless the disk is read-only and we have no Blob token →
  // refuse immediately with the fix (no futile write, no raw EROFS).
  if (isServerless()) {
    return blobNotConfigured();
  }

  try {
    const uploadsDir = join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(join(uploadsDir, filename), buffer);
    // A successful write invalidates any "not writable" probe cache.
    writableCache = { at: Date.now(), value: true };
    return NextResponse.json({ url: `/uploads/${filename}`, storage: "local" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Write failed";
    writableCache = { at: Date.now(), value: false };
    if (/EROFS|EACCES|read-only/i.test(message)) {
      return blobNotConfigured(message);
    }
    return NextResponse.json(
      { error: `Local upload failed (${message}).` },
      { status: 500 },
    );
  }
}
