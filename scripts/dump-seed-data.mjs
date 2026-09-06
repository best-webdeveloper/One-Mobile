// Dump the live SQLite database into prisma/seed-data/*.json.
//
// This captures the CURRENT site content (including rows added via the
// admin panel — e.g. ContactLink entries and slidy-card SiteSettings)
// so a fresh Neon Postgres database can be seeded to the exact same
// state during the Vercel build (prisma/seed.mjs).
//
// Usage: bun prisma/../scripts/dump-seed-data.mjs   (or: bun scripts/dump-seed-data.mjs)
import { PrismaClient } from "@prisma/client";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const db = new PrismaClient();

// model name -> seed-data file name (matches prisma/seed.mjs expectations)
const MODELS = [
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
  "subscriber",
  "chatMessage",
];

const OUT_DIR = join(process.cwd(), "prisma", "seed-data");

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  console.log("Dumping live database → prisma/seed-data/…");
  for (const model of MODELS) {
    const delegate = db[model];
    if (!delegate || typeof delegate.findMany !== "function") {
      console.log(`  · ${model.padEnd(14)} (no delegate, skipped)`);
      continue;
    }
    const rows = await delegate.findMany();
    const file = join(OUT_DIR, `${model}.json`);
    await writeFile(file, JSON.stringify(rows, null, 2), "utf8");
    console.log(`  ✓ ${model.padEnd(14)} ${String(rows.length).padStart(5)} rows → ${model}.json`);
  }
  console.log("✓ Dump complete.");
}

main()
  .catch((e) => {
    console.error("Dump failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
