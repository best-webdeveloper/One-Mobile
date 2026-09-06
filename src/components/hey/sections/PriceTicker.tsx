"use client";

import { useMemo } from "react";
import type { Product } from "@/lib/types";
import { BRAND } from "@/lib/brand";

/* ── Weekly Price Update ticker ──
 *
 * ONE Mobile publishes fresh prices every week on Facebook & Instagram —
 * a core trust signal ("no inquiry games"). This strip echoes that promise
 * with a live marquee of the current catalog: name + price, always visible,
 * always public. Pure CSS transform animation — no JS timers, no layout
 * thrash. Pauses on hover; static scroll-row under reduced motion.
 */

function mondayLabel(d = new Date()): string {
  const date = new Date(d);
  const day = date.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day; // back to Monday
  date.setDate(date.getDate() + diff);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function PriceTicker({
  products,
  onOpenProduct,
}: {
  products: Product[];
  /** Optional: opens the full product quick view when a price chip is
   *  tapped — the ticker doubles as a one-tap catalog index. */
  onOpenProduct?: (p: Product) => void;
}) {
  const week = useMemo(() => mondayLabel(), []);

  // Deterministic, stable ordering so the marquee doesn't reshuffle on
  // re-renders: newest (highest id) first, capped for a comfortable loop.
  const items = useMemo(() => {
    const priced = products.filter((p) => p.price && p.price > 0);
    return [...priced]
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
      .slice(0, 14);
  }, [products]);

  if (items.length === 0) return null;

  const chip = (p: Product, keyPrefix: string) => {
    const name = p.name?.trim() || "Device";
    const price = `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(p.price)} ETB`;
    const inner = (
      <>
        <span className="font-display text-sm font-normal tracking-wide text-ivory/90 transition-colors duration-300 group-hover/tk:text-gold">
          {name}
        </span>
        <span className="font-mono text-xs font-semibold tabular-nums tracking-[0.08em] text-gold-gradient">
          {price}
        </span>
        {/* Diamond separator — champagne→gold→copper metal */}
        <span className="ml-5 inline-block h-1 w-1 rotate-45 bg-gradient-to-br from-champagne via-gold to-copper shadow-[0_0_7px_0_oklch(0.84_0.14_76/0.75)]" aria-hidden />
      </>
    );
    // Interactive chip — tapping a price opens the product quick view.
    if (onOpenProduct) {
      return (
        <button
          key={`${keyPrefix}-${p.id}`}
          type="button"
          onClick={() => onOpenProduct(p)}
          aria-label={`View ${name} — ${price}`}
          className="group/tk mx-5 inline-flex shrink-0 cursor-pointer items-baseline gap-2.5 rounded-sm px-1 transition-[color,background-color,box-shadow] duration-300 hover:bg-gold/[0.07] hover:shadow-[0_0_20px_-6px_oklch(0.84_0.14_76/0.55)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold/70"
        >
          {inner}
        </button>
      );
    }
    return (
      <span
        key={`${keyPrefix}-${p.id}`}
        className="mx-5 inline-flex shrink-0 items-baseline gap-2.5"
      >
        {inner}
      </span>
    );
  };

  const loop = (keyPrefix: string) => items.map((p) => chip(p, keyPrefix));

  return (
    <section
      aria-label="Weekly price update" data-tone="ticker"
      className="relative isolate z-10 border-y border-gold-hairline bg-card/40 backdrop-blur-sm"
    >
      <div className="flex items-stretch overflow-hidden">
        {/* Fixed label block — engraved gold plate */}
        <div className="relative z-10 flex shrink-0 items-center gap-3 bg-[linear-gradient(180deg,oklch(0.93_0.06_88)_0%,oklch(0.78_0.14_84)_45%,oklch(0.6_0.15_55)_100%)] px-4 py-3 shadow-gold-deep sm:px-6">
          {/* static specular streak */}
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_38%,oklch(0.98_0.02_90/0.22)_50%,transparent_62%)]" aria-hidden />
          <span className="absolute inset-y-0 right-0 w-px bg-[oklch(0.3_0.06_45/0.5)]" aria-hidden />
          <span className="flex flex-col leading-tight">
            <span className="font-mono text-[0.58rem] font-semibold tracking-[0.22em] text-[oklch(0.13_0.03_55)]">
              WEEKLY PRICE UPDATE
            </span>
            <span className="font-mono text-[0.55rem] tracking-[0.3em] text-[oklch(0.16_0.04_50/0.85)]">
              WEEK OF {week.toUpperCase()} · {BRAND.promise.toUpperCase()}
            </span>
          </span>
        </div>

        {/* Marquee — two copies for a seamless loop */}
        <div
          className="price-ticker-hover group relative flex flex-1 items-center overflow-hidden"
          style={{
            maskImage:
              "linear-gradient(to right, transparent, black 7%, black 93%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 7%, black 93%, transparent)",
          }}
        >
          <div
            className="price-marquee-track flex whitespace-nowrap will-change-transform"
            style={{
              animation: "price-marquee 46s linear infinite",
            }}
          >
            <div className="flex items-center">{loop("a")}</div>
            <div className="flex items-center" aria-hidden>
              {loop("b")}
            </div>
          </div>
          {/* warm gold-tinted edge glows */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-gold/[0.13] to-transparent sm:w-24" aria-hidden />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-gold/[0.13] to-transparent sm:w-24" aria-hidden />
          <style>{`
            @keyframes price-marquee {
              from { transform: translateX(0); }
              to { transform: translateX(-50%); }
            }
            @media (prefers-reduced-motion: reduce) {
              .price-marquee-track { animation: none !important; }
              .price-ticker-hover:hover .price-marquee-track { animation-play-state: running !important; }
            }
            @media (hover: hover) and (prefers-reduced-motion: no-preference) {
              .price-ticker-hover:hover .price-marquee-track { animation-play-state: paused; }
            }
          `}</style>
        </div>
      </div>
    </section>
  );
}
