"use client";

import { useState } from "react";
import { Sparkles, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { ConnectedProductCard as ProductCard } from "@/components/hey/ProductCard";
import { ProductQuickView } from "@/components/hey/ProductQuickView";

export function YouMightLike({ products }: { products: Product[] }) {
  const [active, setActive] = useState<Product | null>(null);
  if (products.length < 2) return null;
  // faster marquee — duplicate the set
  const loop = [...products, ...products];

  return (
    <section className="relative isolate overflow-hidden border-y border-border py-16 surface-coral grain" data-tone="yml">
      {/* ambient gold radiance pool behind the rail */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[26rem] w-full aura-gold animate-glow-breathe sm:w-[44rem]" />
      </div>
      <div className="mx-auto mb-8 flex max-w-7xl items-end justify-between px-5 sm:px-8">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" />
            <span className="eyebrow-luxe">You might like this</span>
          </div>
          <h3 className="font-display text-2xl text-foreground sm:text-3xl">
            Picks, <span className="text-gold-gradient italic">moving fast.</span>
          </h3>
          <div className="inlay-gold mt-3 h-px w-24" />
        </div>
        <div className="group hidden items-center gap-2 rounded-full border border-gold/20 bg-card/40 px-3.5 py-2 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-gold/50 hover:shadow-[0_8px_28px_-10px_oklch(0.78_0.15_70/0.45)] sm:flex">
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.25em] text-muted-foreground transition-colors duration-300 group-hover:text-champagne">
            hover to pause
          </span>
          <ArrowRight className="h-4 w-4 text-gold/70 transition-[color,transform] duration-300 group-hover:translate-x-0.5 group-hover:text-champagne" />
        </div>
      </div>

      {/* fast marquee — pauses on hover */}
      <div className="group relative">
        {/* gold-tinted edge fades */}
        <div
          className="absolute inset-y-0 left-0 z-10 w-24 sm:w-40"
          style={{
            background:
              "linear-gradient(90deg, var(--background) 2%, color-mix(in oklch, var(--background) 82%, var(--gold)) 45%, transparent 100%)",
          }}
        />
        <div
          className="absolute inset-y-0 right-0 z-10 w-24 sm:w-40"
          style={{
            background:
              "linear-gradient(270deg, var(--background) 2%, color-mix(in oklch, var(--background) 82%, var(--gold)) 45%, transparent 100%)",
          }}
        />
        <div className="flex w-max gap-3 animate-marquee-x [animation-duration:22s] group-hover:[animation-play-state:paused]">
          {loop.map((p, i) => (
            <div
              key={`${p.id}-${i}`}
              className="w-[180px] shrink-0 rounded-2xl transition-shadow duration-500 hover:shadow-[0_18px_50px_-12px_oklch(0.78_0.15_70/0.5)] sm:w-[200px]"
            >
              <ProductCard product={p} onOpen={setActive} compact />
            </div>
          ))}
        </div>
      </div>

      <ProductQuickView product={active} onClose={() => setActive(null)} />
    </section>
  );
}
