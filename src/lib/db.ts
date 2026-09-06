import { PrismaClient } from '@prisma/client'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/* ── Cross-runtime SQLite resolution ─────────────────────────────────
 * Prisma opens `file:` URLs with relative paths against the process
 * working directory, which differs between the sandbox (absolute path
 * in .env — nothing to do) and serverless platforms like Vercel, where
 * the database is traced into the lambda at /var/task/db/custom.db.
 *
 * Before creating the client we locate the file among a few well-known
 * candidates and rewrite DATABASE_URL to the absolute path that exists.
 * If nothing matches, the original value is left untouched so Prisma
 * can surface its own, familiar error. */
function resolveSqliteUrl(): void {
  const url = process.env.DATABASE_URL ?? ''
  if (!url.startsWith('file:')) return
  const raw = url.slice('file:'.length)
  // Absolute path — use as-is when the file is there.
  if (raw.startsWith('/')) {
    if (existsSync(raw)) return
  }
  const candidates = [
    resolve(process.cwd(), raw),
    resolve(process.cwd(), 'db', 'custom.db'),
    resolve('/var/task', raw), // Vercel lambda root
    resolve('/var/task', 'db', 'custom.db'),
    resolve('/var/task', 'api', 'db', 'custom.db'),
  ]
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate)) {
        process.env.DATABASE_URL = 'file:' + candidate
        return
      }
    } catch {
      // fs unavailable — keep original
      return
    }
  }
}

resolveSqliteUrl()

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["warn", "error"],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
