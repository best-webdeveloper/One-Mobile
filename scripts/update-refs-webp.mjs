#!/usr/bin/env node
/**
 * Task 14-a — Update prisma/seed-data/*.json + src/** references from
 * .jpg/.png → .webp for the files that were actually converted.
 *
 * A file counts as "converted" when its .webp exists on disk AND none of the
 * possible original extensions (.jpg/.jpeg/.png) exist anymore (the original
 * was deleted after a successful webp replacement). For such files, any of
 * the three legacy-extension spellings found in seed JSONs / src code is
 * rewritten to the .webp path. Files whose original is still on disk
 * (conversion skipped) are never touched.
 *
 * Run with: node scripts/update-refs-webp.mjs
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = "/home/z/my-project";
const UPLOADS = join(ROOT, "public", "uploads");
const DIRS = ["products", "gallery", "videos", "brand"];
const ORIG_EXTS = [".jpg", ".jpeg", ".png"];

/** oldUrl → webpUrl pairs for every converted file on disk. */
function buildPairs() {
  const pairs = [];
  for (const dir of DIRS) {
    const absDir = join(UPLOADS, dir);
    if (!existsSync(absDir)) continue;
    for (const f of readdirSync(absDir)) {
      if (extname(f).toLowerCase() !== ".webp") continue;
      const base = f.slice(0, -".webp".length);
      const stillHasOriginal = ORIG_EXTS.some((e) => existsSync(join(absDir, base + e)));
      if (stillHasOriginal) continue; // conversion skipped for this file
      for (const e of ORIG_EXTS) {
        pairs.push([`/uploads/${dir}/${base}${e}`, `/uploads/${dir}/${base}.webp`]);
      }
    }
  }
  return pairs;
}

function walk(dir, exts, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.includes(extname(e.name).toLowerCase())) out.push(p);
  }
  return out;
}

function applyPairs(text, pairs) {
  let n = 0;
  const hits = [];
  for (const [from, to] of pairs) {
    if (!text.includes(from)) continue;
    const count = text.split(from).length - 1;
    text = text.split(from).join(to);
    n += count;
    hits.push(`${from} → ${to} (×${count})`);
  }
  return { text, n, hits };
}

function main() {
  const pairs = buildPairs();
  console.log(`Replacement pairs: ${pairs.length} (covers ${pairs.length / ORIG_EXTS.length} converted files)`);

  const targets = [
    ...walk(join(ROOT, "prisma", "seed-data"), [".json"]),
    ...walk(join(ROOT, "src"), [".ts", ".tsx"]),
  ];

  let totalReplaced = 0;
  for (const file of targets) {
    const original = readFileSync(file, "utf8");
    const { text, n, hits } = applyPairs(original, pairs);
    if (n === 0) continue;
    writeFileSync(file, text);
    const rel = file.slice(ROOT.length + 1);
    console.log(`  ✎ ${rel}:`);
    for (const h of hits) console.log(`      ${h}`);
    totalReplaced += n;
  }
  console.log(`\n✔ done — ${totalReplaced} reference(s) updated across seed JSONs + src`);
  if (totalReplaced === 0) console.log("  (nothing found to replace — check the pairs)");
}

main();
