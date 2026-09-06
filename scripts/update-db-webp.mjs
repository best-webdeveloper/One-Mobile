#!/usr/bin/env node
/**
 * Task 14-a — Update SQLite DB references from .jpg/.png → .webp.
 *
 * Steps:
 *  1. Backup db/custom.db → db/custom.db.bak-webp (BEFORE any mutation).
 *  2. Build the replacement map: scan every text column for values that are
 *     exactly "/uploads/{products,gallery,videos,brand}/NAME.{jpg,jpeg,png}"
 *     where the original file no longer exists on disk but the .webp sibling
 *     does (= successfully converted & replaced). Files whose original is
 *     still on disk (conversion skipped) are never touched.
 *  3. For every text column of every table, run parameterized
 *     UPDATE "table" SET "col" = ? WHERE "col" = ?  — exact-match only.
 *  4. Verify: no rows anywhere still reference converted old paths.
 *
 * Run with: node scripts/update-db-webp.mjs   (NOT bun — NAPI issues)
 */
import { copyFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite");

const ROOT = "/home/z/my-project";
const DB_PATH = join(ROOT, "db", "custom.db");
const BACKUP_PATH = join(ROOT, "db", "custom.db.bak-webp");
const UPLOADS = join(ROOT, "public", "uploads");
const DIRS = ["products", "gallery", "videos", "brand"];
const PATH_RE = /^\/uploads\/(products|gallery|videos|brand)\/([A-Za-z0-9._\- ]+)\.(jpg|jpeg|png)$/i;

function main() {
  if (!existsSync(DB_PATH)) {
    console.error("FATAL: db/custom.db not found");
    process.exit(1);
  }

  // ── 1. Backup BEFORE mutating ─────────────────────────────────────
  copyFileSync(DB_PATH, BACKUP_PATH);
  console.log(`✔ backup: db/custom.db → db/custom.db.bak-webp (${statSync(BACKUP_PATH).size} B)`);

  const db = new DatabaseSync(DB_PATH);
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma%'")
      .all();

    // ── 2. Build the replacement map from DB values + disk state ─────
    const map = new Map(); // oldUrl → webpUrl
    const scanCols = [];
    for (const t of tables) {
      const cols = db.prepare(`PRAGMA table_info("${t.name}")`).all();
      for (const c of cols) {
        if (typeof c.type !== "string" || !/TEXT|VARCHAR|CHAR/i.test(c.type)) continue;
        scanCols.push({ table: t.name, column: c.name });
      }
    }

    for (const { table, column } of scanCols) {
      const rows = db
        .prepare(`SELECT DISTINCT "${column}" AS v FROM "${table}" WHERE "${column}" LIKE '/uploads/%'`)
        .all();
      for (const { v } of rows) {
        if (typeof v !== "string") continue;
        const m = v.match(PATH_RE);
        if (!m) continue;
        const [, dir, base, ext] = m;
        if (!DIRS.includes(dir)) continue;
        const origAbs = join(UPLOADS, dir, `${base}.${ext}`);
        const webpAbs = join(UPLOADS, dir, `${base}.webp`);
        if (!existsSync(webpAbs)) continue; // no webp → not converted
        if (existsSync(origAbs)) {
          console.log(`  · ${v}: original still on disk (conversion skipped) → no change`);
          continue;
        }
        map.set(v, `/uploads/${dir}/${base}.webp`);
      }
    }

    console.log(`\nReplacement map (${map.size} entries):`);
    for (const [from, to] of map) console.log(`  ${from} → ${to}`);

    // ── 3. Exact-match parameterized updates ────────────────────────
    const updates = [];
    for (const { table, column } of scanCols) {
      for (const [from, to] of map) {
        const stmt = db.prepare(`UPDATE "${table}" SET "${column}" = ? WHERE "${column}" = ?`);
        const info = stmt.run(to, from);
        if (info.changes > 0) {
          updates.push({ table, column, from, to, changes: info.changes });
          console.log(`  ✎ ${table}.${column}: ${info.changes} row(s) ${from} → ${to}`);
        }
      }
    }
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");

    const totalRows = updates.reduce((n, u) => n + u.changes, 0);
    console.log(`\n✔ DB updated — ${updates.length} column updates, ${totalRows} row(s) total`);

    // ── 4. Verification ──────────────────────────────────────────────
    console.log("\nVerification — rows still referencing converted old paths (must be 0):");
    let bad = 0;
    for (const [from] of map) {
      for (const { table, column } of scanCols) {
        const row = db.prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${column}" = ?`).get(from);
        if (row && row.n > 0) {
          console.log(`  ✗ ${table}.${column} still has ${row.n} row(s) = ${from}`);
          bad += row.n;
        }
      }
    }
    console.log(bad === 0 ? "  ✓ 0 stale references — all converted paths updated" : `  ✗ ${bad} stale references remain!`);

    // Any .jpg/.jpeg/.png left under the four upload dirs at all?
    console.log("\nVerification — ANY remaining /uploads/{products,gallery,videos,brand} refs:");
    let leftovers = 0;
    for (const { table, column } of scanCols) {
      const rows = db
        .prepare(
          `SELECT "${column}" AS v, COUNT(*) AS n FROM "${table}" ` +
            `WHERE "${column}" LIKE '%/uploads/products/%' OR "${column}" LIKE '%/uploads/gallery/%' ` +
            `OR "${column}" LIKE '%/uploads/videos/%' OR "${column}" LIKE '%/uploads/brand/%' ` +
            `GROUP BY "${column}"`,
        )
        .all();
      for (const r of rows) {
        if (!r.v) continue;
        const isOld = /\.(jpg|jpeg|png)$/i.test(r.v);
        console.log(`  ${isOld ? "✗" : "✓"} ${table}.${column} = ${r.v} (×${r.n})`);
        if (isOld) leftovers += r.n;
      }
    }
    console.log(leftovers === 0 ? "  ✓ no .jpg/.jpeg/.png references left in those dirs" : `  ✗ ${leftovers} old-extension refs remain`);

    writeFileSync(
      join(ROOT, "scripts", "webp-db-update.json"),
      JSON.stringify({ updatedColumns: updates.length, updatedRows: totalRows, staleRefs: bad, details: updates }, null, 2),
    );
    console.log("\n✔ details written to scripts/webp-db-update.json");

    if (bad > 0 || leftovers > 0) process.exit(2);
  } finally {
    db.close();
  }
}

main();
