"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronDown, X } from "lucide-react";
import type { Offer } from "@/lib/types";

const accentMap: Record<
  string,
  { bg: string; text: string; sub: string; chip: string }
> = {
  bronze: {
    bg: "linear-gradient(135deg, oklch(0.55 0.1 55), oklch(0.42 0.08 340))",
    text: "text-white",
    sub: "text-white/70",
    chip: "bg-black/30 text-bronze-soft",
  },
  ivory: {
    bg: "linear-gradient(135deg, oklch(0.9 0.01 78), oklch(0.74 0.01 78))",
    text: "text-[oklch(0.18_0.01_60)]",
    sub: "text-[oklch(0.3_0.01_60)]/70",
    chip: "bg-black/10 text-[oklch(0.4_0.05_50)]",
  },
  stone: {
    bg: "linear-gradient(135deg, oklch(0.5 0 78), oklch(0.35 0 78))",
    text: "text-white",
    sub: "text-white/60",
    chip: "bg-black/30 text-bronze-soft",
  },
};

/** Curved corner offer badge — auto-fits text, tiltable, rotatable between offers.
 * Auto-hides when user scrolls past the hero so it doesn't overlap content. */
export function OffersBadge({ offers }: { offers: Offer[] }) {
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState(true);
  const [pastHero, setPastHero] = useState(false);

  // Auto-hide when scrolled past ~90vh (hero height) to avoid overlapping content
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!offers.length) return null;
  const offer = offers[idx % offers.length];
  const accent = accentMap[offer.accent] ?? accentMap.bronze;
  const curve = Math.max(0.4, Math.min(2, offer.curve ?? 1));
  const visible = open && !pastHero;

  return (
    <div
      className={`offers-ribbon pointer-events-none fixed right-0 top-20 z-40 hidden transition-opacity duration-500 sm:top-24 lg:block ${
        pastHero ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="pointer-events-auto relative">
        <AnimatePresence mode="wait">
          {visible && (
            <motion.button
              key={offer.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ type: "spring", damping: 22, stiffness: 240 }}
              onClick={() => setIdx((i) => (i + 1) % offers.length)}
              className="group relative block origin-top-right overflow-hidden shadow-luxe"
              style={{
                background: accent.bg,
                borderRadius: "0 0 0 28px",
                borderBottomLeftRadius: `${curve * 36}px`,
              }}
              aria-label={`Offer: ${offer.title}. Click for next offer.`}
            >
              {/* texture + sheen */}
              <div
                className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.7' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                }}
              />
              <div
                className="pointer-events-none absolute -top-1/2 right-0 h-full w-1/2 opacity-40"
                style={{
                  background:
                    "linear-gradient(110deg, transparent, oklch(1 0 0 / 0.15) 50%, transparent)",
                }}
              />
              <div className="relative flex items-start gap-2.5 px-5 pb-4 pt-3 text-left">
                <Sparkles className="mt-1 h-4 w-4 shrink-0 text-bronze-soft" />
                <div className="max-w-[210px]">
                  {offer.badge && (
                    <div
                      className={`mb-1 inline-block rounded px-1.5 py-0.5 font-mono font-bold uppercase tracking-wider ${accent.chip}`}
                      style={{
                        fontSize: `clamp(0.55rem, ${0.6 + offer.badge.length * 0.005}rem, 0.72rem)`,
                      }}
                    >
                      {offer.badge}
                    </div>
                  )}
                  <div
                    className={`font-display font-semibold leading-tight ${accent.text}`}
                    style={{
                      fontSize: `clamp(0.8rem, ${0.88 + Math.max(0, 28 - offer.title.length) * 0.012}rem, 1.08rem)`,
                    }}
                  >
                    {offer.title}
                  </div>
                  {offer.body && (
                    <div
                      className={`mt-1 leading-snug ${accent.sub}`}
                      style={{
                        fontSize: `clamp(0.64rem, ${0.68 + Math.max(0, 50 - offer.body.length) * 0.008}rem, 0.8rem)`,
                      }}
                    >
                      {offer.body}
                    </div>
                  )}
                  <div
                    className={`mt-2 flex items-center gap-1 font-mono text-[0.55rem] uppercase tracking-widest ${accent.sub}`}
                  >
                    <span>{idx + 1}/{offers.length}</span>
                    <ChevronDown className="h-3 w-3 transition-transform group-hover:translate-y-0.5" />
                  </div>
                </div>
              </div>
            </motion.button>
          )}
        </AnimatePresence>

        {/* controls */}
        {visible && (
          <div className="mt-1.5 flex items-center justify-end gap-1.5 pr-1">
            <button
              onClick={() => setIdx((i) => (i + 1) % offers.length)}
              className="flex h-6 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 font-mono text-[0.55rem] uppercase tracking-widest text-bronze backdrop-blur-sm transition-colors hover:bg-bronze hover:text-black"
              aria-label="Next offer"
            >
              Next
              <ChevronDown className="h-3 w-3" />
            </button>
            <button
              onClick={() => setOpen(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-black/50 text-muted-foreground backdrop-blur-sm transition-colors hover:text-ivory"
              aria-label="Dismiss offers"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        {!visible && (
          <button
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-l-full border border-r-0 border-bronze/40 bg-black/60 text-bronze backdrop-blur-sm transition-colors hover:bg-bronze hover:text-black"
            aria-label="Show offers"
          >
            <Sparkles className="h-4 w-4 animate-pulse" />
          </button>
        )}
      </div>
    </div>
  );
}
