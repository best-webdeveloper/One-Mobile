"use client";

import {
  Instagram,
  Facebook,
  Youtube,
  Globe,
  Phone,
  Mail,
  MapPin,
  ArrowUpRight,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { BRAND, NAV_LINKS } from "@/lib/brand";
import { Newsletter } from "@/components/hey/Newsletter";

// ─── Admin trigger ──────────────────────────────────────────────────
// NORMAL FOOTER LINK — the only admin entrance on the site. A small
// "Admin" writing sitting in the footer signature line, styled exactly
// like the neighbouring footer text so it looks completely normal.
// One click opens the password gate; the correct password leads to
// the admin console where EVERYTHING is editable.
function AdminTrigger() {
  return (
    <button
      onClick={() => window.dispatchEvent(new CustomEvent("hey:open-admin"))}
      className="group inline-flex cursor-pointer select-none items-center gap-1.5 font-mono text-[0.55rem] uppercase tracking-[0.3em] text-champagne/55 transition-colors duration-300 hover:text-champagne focus-visible:text-champagne focus-visible:outline-none active:text-gold-bright"
      aria-label="Admin console (password required)"
      title="Admin console"
      tabIndex={0}
    >
      <Lock className="h-3 w-3 text-champagne/45 transition-colors duration-300 group-hover:text-gold" aria-hidden />
      Admin
    </button>
  );
}

// ─── Static data ───────────────────────────────────────────────────
// Distribute the 6 nav links across the 3 letters of ONE (2 per letter).
// O → Products + Gallery, N → Exchange + Videos, E → Collections + Visit.
type LetterCol = {
  letter: string;
  links: { label: string; href: string }[];
};

const LETTER_COLUMNS: LetterCol[] = [
  {
    letter: "O",
    links: [
      { label: NAV_LINKS[0].label, href: NAV_LINKS[0].href },
      { label: NAV_LINKS[3].label, href: NAV_LINKS[3].href },
    ],
  },
  {
    letter: "N",
    links: [
      { label: NAV_LINKS[1].label, href: NAV_LINKS[1].href },
      { label: NAV_LINKS[2].label, href: NAV_LINKS[2].href },
    ],
  },
  {
    letter: "E",
    links: [
      { label: NAV_LINKS[4].label, href: NAV_LINKS[4].href },
      { label: NAV_LINKS[5].label, href: NAV_LINKS[5].href },
    ],
  },
];

const SUB_BRANDS = [
  { name: "APPLE AT ONE", desc: "iPhone · 12 mini → 17 Pro Max", href: "#sub-brands" },
  { name: "SAMSUNG AT ONE", desc: "Galaxy · 200MP · S Pen", href: "#sub-brands" },
  { name: "GAMING & CREATORS", desc: "PS5 · Cameras · Accessories", href: "#sub-brands" },
];

/* TikTok brand mark — lucide doesn't ship one. */
function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

const SOCIALS: { icon: LucideIcon | React.ComponentType<{ className?: string }>; href: string; label: string }[] = [
  { icon: TikTokIcon, href: "https://tiktok.com/@onemobile77", label: "TikTok" },
  { icon: Instagram, href: BRAND.instagram, label: "Instagram" },
  { icon: Facebook, href: BRAND.facebook, label: "Facebook" },
  { icon: Youtube, href: BRAND.youtube, label: "YouTube" },
  { icon: Globe, href: BRAND.website, label: "Website" },
];

const TITLE_BLOCK: { label: string; value: string }[] = [
  { label: "Project", value: "ONE Mobile" },
  { label: "Category", value: "Mobile Phone Retail" },
  { label: "Tagline", value: "100% Trusted" },
  {
    label: "Sheet",
    value: `© ${new Date().getFullYear()} · 01 / 01`,
  },
];

// ─── Footer ────────────────────────────────────────────────────────
export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-border surface-blush grain" data-tone="footer">
      {/* Top hairline — closing aurora: gold → garnet → emerald whisper spectrum */}
      <div
        className="divider-gold pointer-events-none absolute inset-x-0 top-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, oklch(0.84 0.14 84 / 0.5) 14%, oklch(0.93 0.02 78 / 0.8) 28%, oklch(0.65 0.15 22 / 0.38) 44%, oklch(0.87 0.12 84 / 0.85) 55%, oklch(0.72 0.12 155 / 0.32) 70%, oklch(0.84 0.14 84 / 0.5) 84%, transparent 100%)",
        }}
      />

      {/* Architectural blueprint grid background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, oklch(0.84 0.14 84 / 0.5) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.84 0.14 84 / 0.5) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
        }}
      />

      {/* Bottom closing aurora — gold core with garnet + emerald whispers */}
      <div
        className="pointer-events-none absolute -bottom-32 left-1/2 h-72 w-[70%] -translate-x-1/2 rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(closest-side, oklch(0.84 0.14 84 / 0.08), oklch(0.65 0.15 22 / 0.05) 55%, oklch(0.72 0.12 155 / 0.04) 78%, transparent)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-5 pt-16 pb-0 sm:px-8 sm:pt-24">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8 flex items-center justify-center gap-3"
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/70" />
          <span className="eyebrow-luxe">Architectural Monogram · Final Structure</span>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/70" />
        </motion.div>

        {/* ─── ONE Monogram Structure ─── */}
        <div className="relative">
          {/* Giant ONE letters with nav-link plaques beneath each */}
          <div className="grid grid-cols-3 gap-1 sm:gap-4">
            {LETTER_COLUMNS.map((col, i) => (
              <motion.div
                key={col.letter}
                initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.5,
                  delay: i * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col items-center"
              >
                <span
                  className="text-gold-gradient font-display text-[clamp(5rem,18vw,15rem)] font-light leading-[0.78]"
                  style={{
                    textShadow:
                      "0 30px 80px -20px oklch(0.84 0.14 84 / 0.3), 0 18px 52px -18px oklch(0.76 0.11 8 / 0.15)",
                  }}
                >
                  {col.letter}
                </span>
                <div className="divider-gold mt-3 w-12 sm:mt-4 sm:w-16" />
                <ul className="mt-3 flex flex-col items-center gap-2 sm:mt-4 sm:gap-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="group relative inline-flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground transition-colors hover:text-gold sm:text-[0.7rem]"
                      >
                        <span className="h-1 w-1 rounded-full bg-gold/40 transition-colors group-hover:bg-gold" />
                        {link.label}
                        <span
                          aria-hidden
                          className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-gold to-gold-bright transition-all duration-300 group-hover:w-full"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ─── Sub-brands row ─── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-gold/30 bg-card/40 sm:mt-20 sm:grid-cols-3"
        >
          {SUB_BRANDS.map((s) => (
            <a
              key={s.name}
              href={s.href}
              className="group flex items-center justify-between gap-3 bg-card/40 px-5 py-4 transition-colors hover:bg-gold/[0.06] sm:px-6 sm:py-5"
            >
              <div>
                <div className="font-display text-base text-foreground sm:text-lg">
                  {s.name}
                </div>
                <div className="mt-0.5 font-mono text-[0.55rem] uppercase tracking-[0.25em] text-muted-foreground sm:text-[0.6rem]">
                  {s.desc}
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-gold/60 transition-all group-hover:text-gold group-hover:rotate-12 group-hover:drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.6)] sm:h-5 sm:w-5" />
            </a>
          ))}
        </motion.div>

        {/* ─── Contact info ─── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 grid grid-cols-1 gap-6 sm:mt-12 sm:grid-cols-3"
        >
          <ContactBlock icon={Phone} label="Call">
            <a
              href="tel:+251919733358"
              className="transition-all hover:text-champagne hover:drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.55)]"
            >
              +251 91 973 3358
            </a>
          </ContactBlock>
          <ContactBlock icon={Mail} label="Write">
            <a
              href={`mailto:${BRAND.email}`}
              className="break-all transition-all hover:text-gold-bright hover:drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.5)]"
            >
              {BRAND.email}
            </a>
          </ContactBlock>
          <ContactBlock icon={MapPin} label="Visit">
            Alemnesh Plaza, Bole Medhanialem,
            <br />
            Addis Ababa, Ethiopia
          </ContactBlock>
        </motion.div>

        {/* ─── Social row ─── */}
        <div className="mt-8 flex justify-center gap-2">
          {SOCIALS.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              aria-label={s.label}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-card/40 text-muted-foreground backdrop-blur-sm transition-all hover:border-gold/60 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.15_0.02_55)] hover:shadow-[0_0_24px_-4px_oklch(0.84_0.14_76/0.65)]"
            >
              <s.icon className="h-4 w-4" />
            </a>
          ))}
        </div>

        {/* ─── Newsletter — exclusive deals signup (persists to Subscriber) ─── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-10 max-w-xl"
        >
          <Newsletter />
        </motion.div>

        {/* ─── 100% TRUSTED · BOLE MEDHANIALEM ─── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 flex flex-wrap items-center justify-center gap-4 sm:mt-16"
        >
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/55 sm:w-16" />
          <span className="font-display text-2xl italic sm:text-3xl">
            <span style={{ color: "var(--gold-bright)" }}>100%</span>{" "}
            <span style={{ color: "var(--foreground)" }}>Trusted</span>
          </span>
          <span className="text-gold/40">·</span>
          <span className="font-mono text-[0.65rem] uppercase tracking-[0.35em] text-gold/80 sm:text-xs">
            Bole Medhanialem
          </span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold/55 sm:w-16" />
        </motion.div>
      </div>

      {/* ─── Architectural title block (drawing signature) ─── */}
      <div className="relative mt-12 border-t border-border sm:mt-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-2 gap-px sm:grid-cols-4">
            {TITLE_BLOCK.map((cell) => (
              <div
                key={cell.label}
                className="flex flex-col gap-1 border-b border-border px-4 py-4 last:border-b-0 sm:border-b-0 sm:py-5"
              >
                <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-gold/75">
                  {cell.label}
                </span>
                <span className="font-mono text-[0.7rem] text-foreground/80 sm:text-xs">
                  {cell.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom signature line — like the bottom edge of an architectural drawing.
          Extra bottom padding clears the floating BottomNav (fixed, ~64px +
          safe-area) so the signature is never covered on any viewport. */}
      <div className="relative border-t border-gold/15">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-8">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold/70 shadow-[0_0_8px_oklch(0.84_0.14_76/0.6)]" />
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-champagne/55">
              ONE Mobile · {BRAND.city}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-champagne/55">
              All rights reserved
            </span>
            {/* Normal "Admin" writing — click asks for the password, then leads to the admin console */}
            <AdminTrigger />
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Sub-components ────────────────────────────────────────────────
function ContactBlock({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 border-l border-gold/35 pl-4">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.35)]" />
      <div className="min-w-0">
        <div className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-gold/75">
          {label}
        </div>
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}
