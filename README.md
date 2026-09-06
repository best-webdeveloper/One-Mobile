# ONE Mobile — Premium Company Website

Mobile phone retail store website for **ONE Mobile** (Alemnesh Plaza, Bole
Medhanialem, Addis Ababa, Ethiopia · 100% Trusted).

Built with **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 +
shadcn/ui + Prisma + Framer Motion**, with a fully password-protected
admin panel that can edit *everything* on the site — no code needed.

---

## Highlights

- **Two complete theme systems** — a rich dark "obsidian & gold" theme and
  a bold per-section light theme (every section has its own color identity)
- **Promise wheel** that opens with the main promise centered
- **Product catalog** with categories, sub-brands, quick view, compare,
  wishlist, search palette (Ctrl/⌘ + K)
- **Floating contact card** (gold button) — **draggable by hand**: grab
  it and park it anywhere on the screen (spot is remembered); a tap
  opens the card with clickable phone / location / social entries,
  fully manageable from the admin
- **Gallery, videos, offers, FAQ, testimonials, timeline, stats** — all
  database-driven and admin-editable
- **Image uploads** from the admin panel (auto WebP compression;
  Vercel Blob in production, local disk in dev) — the admin console shows
  a storage badge ("Vercel Blob" / "Local disk" / "Uploads off") so an
  unconnected Blob store is visible **before** the first upload fails
- **Admin link in the footer** — a normal, visible "Admin" writing
  (with a lock icon) in the footer's last line; clicking it always
  asks for the password, then opens the full admin console

## Quick start (local development)

```bash
bun install          # postinstall generates the SQLite Prisma client
bun run db:push      # create the local SQLite database (db/custom.db)
bun run db:seed      # fill it with the content snapshot
bun run dev          # http://localhost:3000
```

Local mode uses **SQLite** (`prisma/schema.sqlite.prisma`) — no external
services needed. See `.env.example` for variables.

## Production deployment

Deployed on **Vercel + Neon (Postgres) + Vercel Blob + GitHub**.
`prisma/schema.prisma` (PostgreSQL) is used on Vercel; the build creates
and seeds the database automatically.

👉 **Full step-by-step guide (no local commands required): [DEPLOYMENT.md](./DEPLOYMENT.md)**

## Admin access

At the very bottom-right of the footer, right after **"All rights
reserved"**, there is a normal-looking **"Admin"** link → click →
enter the admin password. Default dev
password: `onemobile2026` (override with the `NEXT_PUBLIC_ADMIN_PASSWORD`
environment variable — always change it in production).
