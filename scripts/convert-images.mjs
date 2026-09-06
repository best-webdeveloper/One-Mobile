#!/usr/bin/env node
/**
 * Task 14-a — Convert local upload images to WebP siblings.
 *
 * Rules (from task spec):
 *  - Convert: public/uploads/products/*.{jpg,png}, gallery/*.jpg, videos/*.jpg,
 *    brand/*.png (logo → quality 95 or lossless), and the two public/uploads/hey-*
 *    root files ONLY if the database references them.
 *  - NEVER touch: public/one-logo.png, og-image.png, icon-*.png, manifest, logo.svg,
 *    or anything outside public/uploads/.
 *  - Photos → quality 82, effort 6. PNG with transparency → quality 92.
 *  - Replace the original ONLY if the .webp is ≥15% smaller AND decodes correctly
 *    (format=webp, same pixel dimensions, alpha preserved when source had alpha,
 *    full raw pixel decode succeeds). Otherwise keep the original, delete the webp.
 *  - Every decision is logged; a machine-readable report is written to
 *    scripts/webp-conversion-report.json for the DB/seed/code reference updater.
 *
 * Run with: node scripts/convert-images.mjs   (NOT bun — NAPI issues)
 */
import { readdir, stat, rm, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, basename } from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const ROOT = "/home/z/my-project";
const UPLOADS = join(ROOT, "public", "uploads");

const MIN_SAVING = 0.15; // webp must be ≥15% smaller to replace the original

/** Directories + extensions in scope. */
const SCAN = [
  { dir: join(UPLOADS, "products"), exts: [".jpg", ".jpeg", ".png"], category: "photo" },
  { dir: join(UPLOADS, "gallery"), exts: [".jpg", ".jpeg"], category: "photo" },
  { dir: join(UPLOADS, "videos"), exts: [".jpg", ".jpeg"], category: "photo" },
  { dir: join(UPLOADS, "brand"), exts: [".png"], category: "brand" },
];

/** Root-level files — only converted when the DB references them. */
const ROOT_FILES = [
  "hey-1786165978334-qo24tj.jpg",
  "hey-1786167064247-rlsamy.png",
];

/** URL path for a file on disk, e.g. /uploads/products/foo.webp */
const urlOf = (abs) => "/uploads/" + abs.slice(UPLOADS.length + 1).split("\\").join("/");

/** Does any text column in the SQLite DB contain this exact URL string? */
function dbReferences(url) {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(join(ROOT, "db", "custom.db"), { readOnly: true });
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma%'")
      .all();
    for (const t of tables) {
      const cols = db.prepare(`PRAGMA table_info("${t.name}")`).all();
      for (const c of cols) {
        if (!/TEXT|VARCHAR|CHAR/i.test(c.type ?? "") && c.type !== null) continue;
        try {
          const row = db
            .prepare(`SELECT COUNT(*) AS n FROM "${t.name}" WHERE "${c.name}" = ?`)
            .get(url);
          if (row && row.n > 0) return `${t.name}.${c.name}`;
        } catch {
          /* column not queryable — ignore */
        }
      }
    }
  } finally {
    db.close();
  }
  return null;
}

/** Full-decode validation of a generated webp file. */
async function validatesWebp(webpAbs, origMeta) {
  try {
    const meta = await sharp(webpAbs).metadata();
    if (meta.format !== "webp") return `bad format ${meta.format}`;
    if (meta.width !== origMeta.width || meta.height !== origMeta.height)
      return `dimension mismatch ${meta.width}x${meta.height} vs ${origMeta.width}x${origMeta.height}`;
    if (origMeta.hasAlpha && !meta.hasAlpha) return "alpha channel lost";
    // Force a complete decode of the pixel data — catches truncated/corrupt files.
    const { data } = await sharp(webpAbs).raw().toBuffer({ resolveWithObject: true });
    if (!data || data.length === 0) return "empty pixel decode";
    return null; // valid
  } catch (err) {
    return `decode failed: ${err.message}`;
  }
}

/** Build the sharp webp encoder options for a file. */
function encoderOpts(category, origExt, hasAlpha) {
  if (category === "brand") {
    // Logo: lossless is safest for crisp edges; caller also tries q95 lossy
    // and keeps whichever is smaller (both must pass validation).
    return { lossless: true, effort: 6 };
  }
  if (origExt === ".png" && hasAlpha) {
    // Transparent product art (accessories/camera/ps4/ps5): keep edges crisp.
    return { quality: 92, effort: 6, alphaQuality: 100 };
  }
  // Photos (jpg, or png without alpha).
  return { quality: 82, effort: 6 };
}

async function convertOne(abs, category) {
  const ext = extname(abs).toLowerCase();
  const webpAbs = abs.slice(0, abs.length - ext.length) + ".webp";
  const result = {
    file: basename(abs),
    dir: abs.slice(UPLOADS.length + 1, abs.length - basename(abs).length - 1) || "(root)",
    origAbs: abs,
    webpAbs,
    origUrl: urlOf(abs),
    webpUrl: urlOf(webpAbs),
  };

  if (existsSync(webpAbs)) {
    return { ...result, decision: "skip", reason: "webp sibling already exists" };
  }

  let origMeta;
  try {
    origMeta = await sharp(abs).metadata();
  } catch (err) {
    return { ...result, decision: "skip", reason: `source unreadable: ${err.message}` };
  }

  const origSize = (await stat(abs)).size;

  // Generate candidate(s).
  const candidates = [];
  const tryCandidate = async (opts, label) => {
    const tmp = webpAbs + (label === "alt" ? ".alt.tmp" : ".tmp");
    try {
      let pipeline = sharp(abs, { failOn: "none" }).webp(opts);
      // Preserve the ICC profile when present so colors don't shift.
      if (origMeta.icc) pipeline = pipeline.keepIccProfile();
      await pipeline.toFile(tmp);
      const size = (await stat(tmp)).size;
      candidates.push({ tmp, size, label });
    } catch (err) {
      console.log(`    ! ${label} encode failed: ${err.message}`);
      if (existsSync(tmp)) await rm(tmp, { force: true });
    }
  };

  const primary = encoderOpts(category, ext, origMeta.hasAlpha);
  await tryCandidate(primary, "primary");
  // For the brand logo also try the q95 lossy variant; keep the smaller valid one.
  if (category === "brand") {
    await tryCandidate({ quality: 95, effort: 6, alphaQuality: 100 }, "alt");
  }

  if (candidates.length === 0) {
    return { ...result, decision: "skip", reason: "all encodes failed" };
  }

  // Validate candidates (smallest first), keep the first that validates.
  candidates.sort((a, b) => a.size - b.size);
  let chosen = null;
  for (const c of candidates) {
    const err = await validatesWebp(c.tmp, origMeta);
    if (err) {
      console.log(`    ! ${c.label} invalid (${err}) — discarded`);
      await rm(c.tmp, { force: true });
    } else if (!chosen) {
      chosen = c;
    } else {
      await rm(c.tmp, { force: true });
    }
  }
  if (!chosen) {
    for (const c of candidates) await rm(c.tmp, { force: true });
    return { ...result, decision: "skip", reason: "no valid webp candidate" };
  }

  // Rename the chosen temp file to the final .webp path.
  const { rename } = await import("node:fs/promises");
  await rename(chosen.tmp, webpAbs);
  const webpSize = chosen.size;

  const saving = 1 - webpSize / origSize;
  if (saving < MIN_SAVING) {
    // Not worth it — keep the original, remove the webp.
    await rm(webpAbs, { force: true });
    return {
      ...result,
      decision: "kept-original",
      reason: `webp only ${(saving * 100).toFixed(1)}% smaller (< ${MIN_SAVING * 100}%)`,
      origSize,
      webpSize,
    };
  }

  // Replace: delete the original jpg/png.
  await rm(abs, { force: true });
  return {
    ...result,
    decision: "replaced",
    reason: `webp is ${(saving * 100).toFixed(1)}% smaller and validates`,
    origSize,
    webpSize,
  };
}

async function main() {
  console.log("═".repeat(72));
  console.log("Task 14-a — WebP conversion of local upload images");
  console.log("═".repeat(72));

  const jobs = [];
  for (const { dir, exts, category } of SCAN) {
    if (!existsSync(dir)) {
      console.log(`! missing dir ${dir} — skipped`);
      continue;
    }
    const files = (await readdir(dir)).filter((f) => exts.includes(extname(f).toLowerCase()));
    for (const f of files) jobs.push({ abs: join(dir, f), category });
  }

  // Root-level hey-* files: convert ONLY if the DB references them.
  for (const f of ROOT_FILES) {
    const abs = join(UPLOADS, f);
    if (!existsSync(abs)) continue;
    const url = urlOf(abs);
    const ref = dbReferences(url);
    if (ref) {
      console.log(`• ${f}: referenced by ${ref} → will convert`);
      jobs.push({ abs, category: url.endsWith(".png") ? "brand" : "photo" });
    } else {
      console.log(`• ${f}: NOT referenced in database → skipped (per task rule)`);
    }
  }

  const report = [];
  const perDir = new Map();

  for (const { abs, category } of jobs) {
    const rel = abs.slice(UPLOADS.length + 1);
    console.log(`\n→ ${rel} [${category}]`);
    const r = await convertOne(abs, category);
    report.push(r);
    const key = r.dir;
    const agg = perDir.get(key) ?? { files: 0, converted: 0, before: 0, after: 0 };
    agg.files++;
    if (r.decision === "replaced") {
      agg.converted++;
      agg.before += r.origSize;
      agg.after += r.webpSize;
    }
    perDir.set(key, agg);
    console.log(
      `    ${r.decision.toUpperCase()} — ${r.reason}` +
        (r.decision === "replaced"
          ? ` (${r.origSize} B → ${r.webpSize} B)`
          : ""),
    );
  }

  // Summary
  const summary = [...perDir.entries()].map(([dir, a]) => ({
    dir,
    files: a.files,
    converted: a.converted,
    bytesBefore: a.before,
    bytesAfter: a.after,
    bytesSaved: a.before - a.after,
  }));

  let totalBefore = 0,
    totalAfter = 0,
    replacedCount = 0;
  for (const r of report) {
    if (r.decision === "replaced") {
      totalBefore += r.origSize;
      totalAfter += r.webpSize;
      replacedCount++;
    }
  }

  console.log("\n" + "═".repeat(72));
  console.log("SUMMARY (per directory)");
  for (const s of summary) {
    console.log(
      `  ${s.dir.padEnd(10)} ${s.converted}/${s.files} converted · ` +
        `${s.bytesBefore.toLocaleString()} B → ${s.bytesAfter.toLocaleString()} B · saved ${s.bytesSaved.toLocaleString()} B`,
    );
  }
  console.log(
    `\nTOTAL: ${replacedCount}/${report.length} files replaced · ` +
      `${totalBefore.toLocaleString()} B → ${totalAfter.toLocaleString()} B · saved ${(totalBefore - totalAfter).toLocaleString()} B ` +
      `(${totalBefore ? (((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1) : 0}%)`,
  );

  // Machine-readable report for the DB / seed / code updater.
  const out = {
    generatedAt: new Date().toISOString(),
    minSaving: MIN_SAVING,
    summary,
    total: { files: report.length, replaced: replacedCount, bytesBefore: totalBefore, bytesAfter: totalAfter },
    // Only the files whose original was actually deleted → references must be updated.
    replacements: report
      .filter((r) => r.decision === "replaced")
      .map((r) => ({ from: r.origUrl, to: r.webpUrl, origSize: r.origSize, webpSize: r.webpSize })),
    decisions: report.map((r) => ({
      file: `/${r.dir}/${r.file}`.replace("/(root)/", "/"),
      decision: r.decision,
      reason: r.reason,
    })),
  };
  const { writeFile } = await import("node:fs/promises");
  await writeFile(join(ROOT, "scripts", "webp-conversion-report.json"), JSON.stringify(out, null, 2));
  console.log("\n✔ report written to scripts/webp-conversion-report.json");
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
