import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

/**
 * GET /uploads/...
 *
 * Serves uploaded image files from the public/uploads/ directory.
 *
 * Why this exists:
 *   In Next.js standalone production mode, files in `public/` are served
 *   as static assets — but ONLY the ones present at boot time. Files
 *   created at runtime (i.e. user-uploaded images) are NOT picked up by
 *   the static file server, so we need this route handler to serve them
 *   dynamically. In dev mode, this route is harmless (the static handler
 *   would also work).
 *
 * The route reads the file from disk and returns it with the correct
 * Content-Type based on the extension. We also set long cache headers
 * since uploaded images are immutable (filename includes a timestamp +
 * random hex, so the same URL never points to different content).
 */
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;

  // Reject anything that tries to escape the uploads dir.
  if (segments.some((s) => s.includes("..") || s.includes("/") || s.startsWith("\\"))) {
    return new NextResponse("Not found", { status: 404 });
  }

  const filename = segments.join("/");
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    return new NextResponse("Unsupported file type", { status: 415 });
  }

  // Resolve the uploads dir. In standalone production this is
  // `<cwd>/public/uploads`. In dev it's `<cwd>/public/uploads`.
  const uploadsDir = join(process.cwd(), "public", "uploads");
  const filePath = join(uploadsDir, filename);

  try {
    // Verify the file exists and is a regular file.
    const info = await stat(filePath);
    if (!info.isFile()) {
      return new NextResponse("Not found", { status: 404 });
    }
    const data = await readFile(filePath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Accept-Ranges": "bytes",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
