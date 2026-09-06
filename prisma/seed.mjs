// ONE Mobile — database seed (plain ESM JavaScript — runs with BOTH
// `node` on Vercel and `bun` locally; no TypeScript step needed).
//
// Data source: prisma/seed-data/*.json — a dump of the live site content
// (products, videos, gallery, contact links, site settings, …).
//
// DEPLOY BEHAVIOUR (Vercel + Neon):
//   Runs on every build AFTER `prisma db push` (see vercel.json
//   buildCommand). DEFAULT MODE = "seed if empty":
//     • First deploy  → empty Neon tables → everything is inserted.
//     • Later deploys → tables already have data (your live edits made
//       through the admin panel!) → NOTHING is touched. Your content
//       edits survive redeploys.
//
//   `--force` = replace mode: deletes all content-model rows and
//   re-inserts the seed-data (a hard reset to the JSON snapshot).
//   Subscriber + chat-message data (real visitor data) is ALWAYS
//   preserved — force mode never deletes it.
//
// Usage:
//   node prisma/seed.mjs          (on Vercel, automatic)
//   bun prisma/seed.mjs           (local)
//   bun prisma/seed.mjs --force   (local hard reset)

import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const FORCE = process.argv.includes("--force");

const db = new PrismaClient();

// Content models: seeded from JSON. In default mode only inserted when
// the table is EMPTY (live admin edits are never overwritten).
const CONTENT_MODELS = [
  "subBrand",
  "branch",
  "product",
  "video",
  "galleryImage",
  "infoCard",
  "timeline",
  "offer",
  "faq",
  "testimonial",
  "siteSetting",
  "contactLink",
];

// User-data models: created by site visitors at runtime. Never deleted —
// inserted only when missing (by unique key where one exists).
const USER_DATA_MODELS = ["subscriber", "chatMessage"];

const ALL_MODELS = [...CONTENT_MODELS, ...USER_DATA_MODELS];

async function loadJson(file) {
  const path = join(process.cwd(), "prisma", "seed-data", `${file}.json`);
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function seedModel(name, { userData }) {
  const delegate = db[name];
  if (!delegate || typeof delegate.count !== "function") {
    console.log(`  · ${name.padEnd(14)} (no delegate — skipped)`);
    return 0;
  }
  const rows = await loadJson(name);
  if (rows.length === 0) {
    console.log(`  · ${name.padEnd(14)} 0 rows in seed-data (skipped)`);
    return 0;
  }

  const existing = await delegate.count();

  // Default mode: table already has data → live admin edits win. Skip.
  if (existing > 0 && !FORCE) {
    console.log(
      `  = ${name.padEnd(14)} ${String(existing).padStart(5)} rows already present — preserved (admin edits kept)`
    );
    return 0;
  }

  // Force mode for content models: wipe + replace with the JSON snapshot.
  if (FORCE && !userData && typeof delegate.deleteMany === "function") {
    try {
      const result = await delegate.deleteMany({});
      if (result.count > 0) {
        console.log(`  🗑  ${name.padEnd(14)} deleted ${result.count} rows (force reset)`);
      }
    } catch {
      /* continue to insert */
    }
  }

  // Insert everything (skipDuplicates keeps user-data + unique keys safe).
  if (typeof delegate.createMany === "function") {
    try {
      await delegate.createMany({ data: rows, skipDuplicates: true });
      console.log(`  ✓ ${name.padEnd(14)} ${String(rows.length).padStart(5)} rows inserted`);
      return rows.length;
    } catch (err) {
      console.warn(
        `  ! ${name} createMany failed (${String(err.message || err).slice(0, 90)}) — per-row insert…`
      );
    }
  }

  let inserted = 0;
  for (const row of rows) {
    try {
      await delegate.create({ data: row });
      inserted++;
    } catch {
      /* duplicate / constraint — skip */
    }
  }
  console.log(`  ✓ ${name.padEnd(14)} ${String(inserted).padStart(5)} / ${rows.length} rows (per-row)`);
  return inserted;
}

async function main() {
  console.log("Seeding ONE Mobile database from prisma/seed-data/…");
  console.log(
    `  mode: ${FORCE ? "FORCE (replace content from JSON snapshot)" : "seed-if-empty (live data preserved)"}`
  );
  console.log("");

  let total = 0;
  console.log("  ── Content models ──");
  for (const model of CONTENT_MODELS) {
    total += await seedModel(model, { userData: false });
  }

  console.log("");
  console.log("  ── User-data models (visitor data, always preserved) ──");
  for (const model of USER_DATA_MODELS) {
    total += await seedModel(model, { userData: true });
  }

  console.log("");
  console.log(`✓ Seed complete — ${total} records inserted.`);

  console.log("");
  console.log("  Final DB counts:");
  for (const model of ALL_MODELS) {
    try {
      const count = await db[model].count();
      console.log(`    ${model.padEnd(14)} ${count}`);
    } catch {
      console.log(`    ${model.padEnd(14)} (count failed)`);
    }
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
