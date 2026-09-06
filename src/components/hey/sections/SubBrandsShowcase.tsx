"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Smartphone, Laptop, Crown, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { SubBrand } from "@/lib/types";
import { SectionTitle } from "@/components/hey/primitives";

const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  laptop: Laptop,
  crown: Crown,
};

/* Per-collection accents, re-executed in the luxury metal family —
   gold (Apple), champagne (Samsung), copper (Gaming & Creators). */
const ACCENTS: Record<string, { ring: string; glow: string; text: string; chip: string }> = {
  bronze: {
    ring: "border-gold/40",
    glow: "bg-gold/[0.08]",
    text: "text-gold-bright",
    chip: "bg-gold/10 text-gold-bright border-gold/30",
  },
  stone: {
    ring: "border-copper/40",
    glow: "bg-copper/[0.08]",
    text: "text-copper",
    chip: "bg-copper/10 text-copper border-copper/30",
  },
  ivory: {
    ring: "border-champagne/30",
    glow: "bg-champagne/[0.06]",
    text: "text-champagne",
    chip: "bg-champagne/10 text-champagne border-champagne/30",
  },
};

export function SubBrandsShowcase({ brands }: { brands: SubBrand[] }) {
  const [active, setActive] = useState(0);
  const reducedMotion = useReducedMotion();
  if (!brands.length) return null;
  const sb = brands[active];
  const accent = ACCENTS[sb.accent] ?? ACCENTS.bronze;
  const Icon = (sb.icon && ICONS[sb.icon]) || Smartphone;
  const catalog = sb.catalog?.split("\n").filter(Boolean) ?? [];

  return (
    <section id="sub-brands" className="relative isolate overflow-hidden py-16 sm:py-24 surface-teal grain" data-tone="subbrands">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute right-0 top-1/4 h-96 w-96 rounded-full bg-gold/[0.06] blur-[120px]" />
        {/* Ambient gold radiance pool behind the collection trio */}
        <motion.div
          className="absolute left-1/2 top-1/2 h-[46rem] w-[46rem] -translate-x-1/2 -translate-y-1/2 aura-gold"
          animate={
            reducedMotion
              ? { opacity: 0.7 }
              : { opacity: [0.55, 0.95, 0.55], scale: [1, 1.05, 1] }
          }
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto mb-12 max-w-7xl px-5 sm:px-8">
        <SectionTitle
          index="01 — The House of ONE"
          eyebrow="Three Collections"
          title={
            <>
              One promise, <span className="text-gold-gradient italic">three collections.</span>
            </>
          }
          subtitle="Apple, Samsung, and Gaming & Creators — every device carries the same 100% Trusted guarantee, wrapped in three distinct worlds."
        />
      </div>

      {/* Brand selector tabs — desktop only */}
      <div className="mx-auto mb-10 hidden max-w-7xl flex-wrap justify-center gap-3 px-8 lg:flex">
        {brands.map((b, i) => {
          const a = ACCENTS[b.accent] ?? ACCENTS.bronze;
          const I = (b.icon && ICONS[b.icon]) || Smartphone;
          return (
            <button
              key={b.id}
              onClick={() => setActive(i)}
              className={`group flex items-center gap-2.5 rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
                i === active
                  ? `${a.chip} scale-105 shadow-[0_2px_18px_-6px_oklch(0.84_0.14_76/0.55)]`
                  : "border-gold/15 text-champagne hover:border-gold/35 hover:text-gold-bright hover:shadow-[0_2px_14px_-8px_oklch(0.84_0.14_76/0.4)]"
              }`}
            >
              <I
                className={`h-4 w-4 transition-colors ${
                  i === active ? "" : "text-gold drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.3)]"
                }`}
              />
              <span className="font-display">{b.name}</span>
              {b.tagline && (
                <span className="font-mono text-[0.55rem] uppercase tracking-widest opacity-60">
                  · {b.tagline}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile: horizontal swipeable brand cards */}
      <div className="mb-8 flex gap-3 overflow-x-auto no-scrollbar px-5 pb-2 lg:hidden snap-x snap-mandatory">
        {brands.map((b, i) => {
          const a = ACCENTS[b.accent] ?? ACCENTS.bronze;
          const I = (b.icon && ICONS[b.icon]) || Smartphone;
          const bCatalog = b.catalog?.split("\n").filter(Boolean) ?? [];
          return (
            <div
              key={b.id}
              className={`card-luxe relative w-[85vw] shrink-0 snap-center overflow-hidden rounded-3xl border ${a.ring} p-5 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-gold/50 hover:shadow-gold-deep hover:ring-1 hover:ring-gold/40`}
            >
              <div className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full ${a.glow} blur-[60px]`} />
              {/* inner top light */}
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-champagne/40 to-transparent" />
              <div className="relative">
                <div className="mb-4 flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${a.ring} ${a.glow} ${a.text}`}>
                    <I className="h-5 w-5 drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.3)]" />
                  </div>
                  <div>
                    <div className={`font-mono text-[0.55rem] uppercase tracking-[0.35em] ${a.text}`}>
                      {b.tagline}
                    </div>
                    <h3 className="font-display text-xl tracking-tight text-ivory-gradient">{b.name}</h3>
                  </div>
                </div>
                <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
                  {b.description}
                </p>
                {bCatalog.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {bCatalog.slice(0, 3).map((line, ci) => {
                      const [head] = line.split("—");
                      return (
                        <div key={ci} className="flex items-center gap-2 text-xs text-foreground/80">
                          <span className={`font-mono text-[0.55rem] tabular-nums ${a.text}`}>{String(ci + 1).padStart(2, "0")}</span>
                          {head?.trim()}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[0.55rem] font-medium ${a.chip}`}>
                    <span style={{ color: 'var(--gold-bright)' }}>100%</span><span style={{ color: 'var(--foreground)' }}> Trusted</span>
                  </span>
                  <span className="rounded-full border border-gold/25 bg-gold/[0.04] px-2 py-0.5 text-[0.55rem] font-medium text-muted-foreground">
                    Weekly Prices
                  </span>
                </div>
                {/* pagination dots */}
                <div className="mt-4 flex justify-center gap-1.5">
                  {brands.map((_, di) => (
                    <span
                      key={di}
                      className={`h-1.5 rounded-full transition-all ${
                        di === i ? "w-5 bg-gold" : "w-1.5 bg-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active brand panel — desktop only */}
      <div className="mx-auto hidden max-w-7xl px-8 lg:block">
        <AnimatePresence mode="wait">
          <motion.div
            key={sb.id}
            initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -24, filter: "blur(8px)" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`card-luxe relative overflow-hidden rounded-3xl border ${accent.ring} grain p-6 sm:p-10`}
          >
            {/* accent glow */}
            <div className={`pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full ${accent.glow} blur-[80px]`} />
            {/* engraved top specular */}
            <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-champagne/50 to-transparent" />

            <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
              {/* left — identity */}
              <div>
                <div className="mb-5 flex items-center gap-4">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${accent.ring} ${accent.glow} ${accent.text}`}>
                    <Icon className="h-7 w-7 drop-shadow-[0_0_10px_oklch(0.84_0.14_76/0.35)]" />
                  </div>
                  <div>
                    <div className={`font-mono text-[0.6rem] uppercase tracking-[0.35em] ${accent.text}`}>
                      {sb.tagline}
                    </div>
                    <h3 className="font-display text-3xl tracking-tight text-ivory-gradient sm:text-4xl">
                      {sb.name}
                    </h3>
                  </div>
                </div>
                <p className="text-pretty text-base leading-relaxed text-muted-foreground">
                  {sb.description}
                </p>
                {sb.audience && (
                  <div className="mt-5 rounded-2xl border border-gold/25 bg-gold/[0.05] p-4">
                    <div className="mb-1 font-mono text-[0.55rem] uppercase tracking-[0.3em] text-champagne/80">
                      Target Audience
                    </div>
                    <p className="text-sm text-foreground/90">{sb.audience}</p>
                  </div>
                  )}
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className={`rounded-full border px-3 py-1 text-[0.65rem] font-medium ${accent.chip}`}>
                    <span style={{ color: 'var(--gold-bright)' }}>100%</span><span style={{ color: 'var(--foreground)' }}> Trusted</span>
                  </span>
                  <span className="rounded-full border border-gold/25 bg-gold/[0.04] px-3 py-1 text-[0.65rem] font-medium text-muted-foreground">
                    Weekly Prices
                  </span>
                  <span className="rounded-full border border-gold/25 bg-gold/[0.04] px-3 py-1 text-[0.65rem] font-medium text-muted-foreground">
                    Phone Exchange
                  </span>
                </div>
              </div>

              {/* right — catalog */}
              <div className="relative">
                <div className="mb-4 flex items-center justify-between">
                  <span className="eyebrow-luxe">
                    Core Catalog
                  </span>
                  <span className={`font-mono text-[0.6rem] tabular-nums ${accent.text}`}>
                    {catalog.length} lines
                  </span>
                </div>
                <ul className="flex flex-col gap-2">
                  {catalog.map((line, i) => {
                    const [head, ...rest] = line.split("—");
                    return (
                      <motion.li
                        key={line}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + i * 0.07 }}
                        className="group relative overflow-hidden rounded-xl border border-gold/20 bg-card/40 p-3.5 transition-colors duration-300 hover:border-gold/45 hover:bg-gold/[0.06]"
                      >
                        <div className="flex items-start gap-3">
                          <span className={`mt-0.5 font-mono text-[0.6rem] tabular-nums ${accent.text}`}>
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {head?.trim()}
                            </div>
                            {rest.length > 0 && (
                              <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {rest.join("—").trim()}
                              </div>
                            )}
                          </div>
                        </div>
                        <ArrowUpRight className="absolute right-3 top-3 h-3.5 w-3.5 text-gold/60 opacity-0 transition-opacity group-hover:opacity-100" />
                      </motion.li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
