# 🚀 ONE Mobile — Complete Deployment Guide

**Deploy the ONE Mobile website to Vercel using GitHub + Neon (Postgres) + Vercel Blob — with ZERO commands run on your laptop.**

Everything below is done **in your browser**: unzip the source, upload it to
GitHub, create a free Neon database, connect it on Vercel, and deploy.
The database schema is created and seeded **automatically** during the
first Vercel build — you never run anything yourself.

Total time: **~15 minutes.**

---

## Architecture (what you're building)

| Layer | Service | What it does |
|---|---|---|
| Source code | **GitHub** (free) | Stores the website code; Vercel builds from it |
| Hosting | **Vercel** (free Hobby plan) | Builds + serves the website on a global CDN |
| Database | **Neon** (free plan) | Postgres database — all your content/products live here |
| File uploads | **Vercel Blob** (free tier included) | Stores images you upload from the admin panel |

What happens on every Vercel build (automatic, from `vercel.json`):
1. `bun install` → installs dependencies (Prisma client generated for Postgres)
2. `prisma db push` → creates/updates the tables in your Neon database
3. `prisma/seed.mjs` → **first build only**: fills the database with all site content
4. `next build` → builds the website

> 💡 Later deploys **never overwrite** your content: the seed only runs
> when a table is empty. Everything you edit in the admin panel is
> preserved forever, and image uploads go to Vercel Blob.

---

## Step 1 — Get the source code ready

1. Download the source ZIP (`one-mobile-source.zip`) — from the chat,
   or from the live site: scroll to the footer → hover the invisible
   text just right of **"All rights reserved"** → click it → enter the
   admin password → **Download Source**.
2. **Unzip it** on your computer (right-click → Extract All). That's the
   only thing you do locally — no terminal, no commands.

---

## Step 2 — Upload the code to GitHub

1. Go to **[github.com](https://github.com)** and sign up / log in.
2. Click the **`+`** (top-right) → **New repository**.
   - Repository name: `one-mobile` (anything you like)
   - Visibility: **Private** (recommended)
   - Do **NOT** add a README, .gitignore, or license (the project
     already has them) → click **Create repository**.
3. On the next screen ("Quick setup"), click **"uploading an existing
   file"** (the small link).
4. Open your unzipped folder, **select ALL files and folders inside it**
   (`src`, `prisma`, `public`, `scripts`, `examples`, `vercel.json`,
   `.env.example`, `DEPLOYMENT.md`, `README.md`, `package.json`, etc.)
   and **drag them together** into the GitHub upload page.
   - Wait for everything to finish uploading (the file count stops
     changing and no spinner remains).
   - Make sure `vercel.json` uploaded (refresh if you don't see it —
     dotfiles like `.gitignore` and `.env.example` can be re-added;
     they're helpful but **not required**).
5. Click **Commit changes**.

✅ Your code is now on GitHub.

---

## Step 3 — Create the Neon Postgres database

1. Go to **[neon.tech](https://neon.tech)** → **Sign Up** (use Google or
   GitHub login — easiest).
2. After signup, a project is created automatically (or click
   **Create project**): name it `one-mobile`, keep the default region,
   click **Create**.
3. You land on the project **Dashboard**. Find the **Connection string**
   panel. Neon shows **two** connection strings (if you only see one,
   click the dropdown/toggle that says **"Pooler"** vs **"Direct"**):
   - **Pooled connection** — the host contains **`-pooler`**
     → this becomes `DATABASE_URL`
   - **Direct connection** — host has no `-pooler`
     → this becomes `DIRECT_DATABASE_URL`
4. **Keep this browser tab open** — you'll copy both strings in Step 4.

> 💡 If your connection string contains `&channel_binding=require`,
> delete that part (Prisma doesn't use it).

---

## Step 4 — Import the project into Vercel + set variables

1. Go to **[vercel.com](https://vercel.com)** → **Sign Up / Log In**
   (easiest: **Continue with GitHub** — this also connects your GitHub
   account so Vercel can see your repo).
2. Click **Add New → Project**.
3. Find the `one-mobile` repository → click **Import**.
4. On the configuration screen:
   - Framework Preset: **Next.js** (auto-detected — leave as is)
   - Root Directory: leave as is
   - Build / Install: already configured by `vercel.json` — leave as is
5. **Before clicking Deploy**, expand **Environment Variables** and add
   these three (for Environment, keep **All** / Production + Preview + Development):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon **Pooled** connection string **+ add these two parameters at the end**: `&pgbouncer=true&connection_limit=1` — e.g. `postgresql://user:pass@ep-xxx-pooler-xxx.aws.neon.tech/neondb?sslmode=require&pgbouncer=true&connection_limit=1` |
   | `DIRECT_DATABASE_URL` | Neon **Direct** connection string (no `-pooler` in the host), e.g. `postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require` |
   | `NEXT_PUBLIC_ADMIN_PASSWORD` | **Your own secret admin password** (you'll use it to open the admin panel from the footer — choose anything, e.g. `One-Mobile-2026!`) |

6. Click **Deploy**.
   - The build takes ~2–4 minutes (install → database create + seed →
     website build).
   - ⚠️ Image uploads aren't enabled yet (that's Step 5) — everything
     else works after this deploy.

---

## Step 5 — Create the Vercel Blob store (image uploads)

1. In your Vercel project dashboard, open the **Storage** tab.
2. Click **Create Database** → choose **Blob** → name it
   `one-mobile-uploads` → click **Create**.
3. Connect it to your `one-mobile` project when prompted. Vercel
   automatically adds the `BLOB_READ_WRITE_TOKEN` environment variable —
   **you never see or set it manually**.
4. Go to the **Deployments** tab → open the most recent deployment →
   click the **⋯** menu → **Redeploy** → Deploy.
   (The new Blob token must be present in the running app.)

✅ Done! Every image you upload in the admin panel now lives on Vercel
Blob's CDN with a permanent URL. The admin console's header badge shows
green **"Vercel Blob"** when connected (amber **"Uploads off"** means
Step 5 is not done yet).

---

## Step 6 — Verify your live site

After the final deploy, click **Visit** (or your `*.vercel.app` URL):

- ✅ Homepage, products, gallery, videos, FAQ, contact card all render
- ✅ Click the **gold button** (bottom-right) → contact info card opens,
  every tile is clickable (call / map / social media)
- ✅ Toggle **light/dark mode** (top-right)
- ✅ Phone bottom bar shows **3 tabs**: Home · Products · Explore
  (the Admin button is gone — admin moved to the footer)

---

## Step 7 — Open the admin panel

The admin entrance is a small, normal-looking **"Admin"** link in the
footer's last line — it always asks for the password before letting
you in:

1. Scroll to the very bottom of the site (footer).
2. Look at the last line — bottom-right area, right **after the words
   "All rights reserved"**.
3. **Click "Admin"** (it has a tiny lock icon next to it).
4. The password box appears → type your `NEXT_PUBLIC_ADMIN_PASSWORD`
   → the full admin console opens.

From the console you can edit **everything**: products, prices, images
(upload from your device — they go to Vercel Blob), videos, gallery,
offers, FAQs, testimonials, contact links (the floating card), site
texts, and more. Changes go live within ~30 seconds (short cache).

> There is also a second hidden shortcut: **triple-click the year** in
> the footer's title block for the quick inline editor.

---

## Daily use after deployment

| I want to… | How |
|---|---|
| Change products / prices / images / texts | Hidden footer admin → edit → Save (instant) |
| Add contact entries to the floating card | Admin → **Store** → **Contact Links** → Add |
| Upload a new product photo | Admin → any image field → **Upload** (goes to Vercel Blob automatically) |
| Update the website CODE | Edit files on GitHub (or re-upload) → Vercel redeploys automatically |
| Change the admin password | Vercel → Settings → Environment Variables → change `NEXT_PUBLIC_ADMIN_PASSWORD` → Redeploy |

Your content is **never** lost on redeploy — the seed only fills empty
tables, and uploads live in Blob.

---

## Troubleshooting

**Build fails at "prisma db push"**
→ `DIRECT_DATABASE_URL` is missing or wrong. Re-copy the **Direct**
connection string from the Neon dashboard (host **without** `-pooler`),
update it in Vercel → Settings → Environment Variables, and redeploy.

**"Can't reach database" / errors on the live site**
→ Check `DATABASE_URL` uses the **Pooled** string (host **with**
`-pooler`) plus `&pgbouncer=true&connection_limit=1`, and that both env
vars are set for **Production**.

**First page load after idle is slow (~1–3 s)**
→ Neon's free tier pauses idle databases; the first visit wakes it.
It's normal and only affects the very first request after ~5 minutes
of no traffic.

**Image upload fails with "read-only file system" / `EROFS` / "Uploads off" badge**
→ The Blob store isn't attached, so uploads have nowhere to live (the
serverless filesystem is read-only). Fix: Vercel → your project → **Storage**
→ **Create Database** → **Blob** → connect it to the project (this sets
`BLOB_READ_WRITE_TOKEN` automatically) → **Deployments → ⋯ → Redeploy**
(Step 5). The admin console's header badge turns green **"Vercel Blob"**
when it's fixed; until then you can paste image URLs instead of uploading.

**Admin password not accepted**
→ You set `ADMIN_PASSWORD` but not `NEXT_PUBLIC_ADMIN_PASSWORD`. Set
`NEXT_PUBLIC_ADMIN_PASSWORD` (the panel + APIs both use it) and redeploy.

**Deploy fails with "vercel.json" errors**
→ Make sure `vercel.json` was included in the GitHub upload (repo root).

---

## What's in the box (source ZIP)

```
├─ src/            The website (Next.js 16, App Router, TypeScript)
├─ prisma/
│  ├─ schema.prisma          Postgres schema (production / Neon)
│  ├─ schema.sqlite.prisma   SQLite schema (local dev only)
│  ├─ seed.mjs               Auto-seed used during Vercel build
│  └─ seed-data/             JSON snapshot of all site content
├─ public/         Logos, product/gallery images, PWA icons
├─ scripts/        postinstall + seed tools
├─ vercel.json     Vercel build configuration (install + build commands)
├─ .env.example    Documentation of the environment variables
├─ DEPLOYMENT.md   This guide
└─ README.md       Project overview
```

Enjoy your deployed site! 🎉
