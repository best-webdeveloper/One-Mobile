#!/usr/bin/env node
/**
 * postinstall — generate the RIGHT Prisma client for this environment.
 *
 * Why this exists:
 *   The project ships TWO Prisma schemas with an identical data model:
 *     • prisma/schema.prisma         → PostgreSQL (production: Vercel + Neon)
 *     • prisma/schema.sqlite.prisma  → SQLite (local dev / sandbox)
 *
 *   Only ONE client can be generated into node_modules at a time, so we
 *   pick based on the environment:
 *     • VERCEL=1 (building on Vercel)            → PostgreSQL schema
 *     • DATABASE_URL starts with postgres://     → PostgreSQL schema
 *     • anything else (local dev, no DB URL)     → SQLite schema
 *
 *   On Vercel this runs automatically after `bun install`, BEFORE the
 *   build command (which also re-runs `prisma db push` → generate).
 */
import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL || "";
const onVercel = process.env.VERCEL === "1";
const usePostgres = onVercel || dbUrl.startsWith("postgres");

const schema = usePostgres
  ? "prisma/schema.prisma"
  : "prisma/schema.sqlite.prisma";

console.log(`> prisma generate --schema ${schema}`);
try {
  execSync(`npx prisma generate --schema ${schema}`, {
    stdio: "inherit",
    env: process.env,
  });
} catch {
  // Never hard-fail the install — `prisma db push` in the build command
  // (or `db:generate` locally) will regenerate the client anyway.
  console.warn(
    `! prisma generate failed for ${schema} — it will be retried by db:push / build.`
  );
  process.exit(0);
}
