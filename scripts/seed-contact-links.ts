/**
 * Seeds the ContactLink table with ONE Mobile's real direct-contact
 * entries. Idempotent: only inserts when the table is empty, so it can
 * be re-run safely.
 *
 * Run: bun run scripts/seed-contact-links.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED = [
  {
    label: "Call the shop",
    detail: "+251 91 973 3358",
    href: "tel:+251919733358",
    kind: "phone",
    accent: "emerald",
    order: 0,
  },
  {
    label: "Second line",
    detail: "0911 95 67 91",
    href: "tel:0911956791",
    kind: "phone",
    accent: "teal",
    order: 1,
  },
  {
    label: "Visit the store",
    detail: "Alemnesh Plaza · Bole Medhanialem",
    href: "https://www.google.com/maps/search/?api=1&query=Alemnesh+Plaza%2C+Bole+Medhanialem%2C+Addis+Ababa%2C+Ethiopia",
    kind: "place",
    accent: "garnet",
    order: 2,
  },
  {
    label: "Instagram",
    detail: "@onemobileth",
    href: "https://instagram.com/onemobileth",
    kind: "instagram",
    accent: "plum",
    order: 3,
  },
  {
    label: "TikTok",
    detail: "@onemobile77",
    href: "https://tiktok.com/@onemobile77",
    kind: "tiktok",
    accent: "sapphire",
    order: 4,
  },
  {
    label: "Facebook",
    detail: "onemobilethio",
    href: "https://facebook.com/onemobilethio",
    kind: "facebook",
    accent: "sapphire",
    order: 5,
  },
  {
    label: "YouTube",
    detail: "@onemobileth",
    href: "https://youtube.com/@onemobileth",
    kind: "youtube",
    accent: "garnet",
    order: 6,
  },
  {
    label: "Email",
    detail: "info@onemobileth.com",
    href: "mailto:info@onemobileth.com",
    kind: "email",
    accent: "gold",
    order: 7,
  },
];

async function main() {
  const existing = await prisma.contactLink.count();
  if (existing > 0) {
    console.log(`ContactLink already has ${existing} rows — skipping seed.`);
    return;
  }
  await prisma.contactLink.createMany({ data: SEED });
  console.log(`Seeded ${SEED.length} contact links.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
