"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Smartphone,
  Gamepad2,
  Camera,
  Headphones,
  Watch,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { SectionTitle } from "@/components/hey/primitives";
import type { Product } from "@/lib/types";
import { formatETB } from "@/lib/brand";
import { ProductQuickView } from "@/components/hey/ProductQuickView";

type Category = {
  key: string;
  label: string;
  icon: LucideIcon;
  tagline: string;
  description: string;
  accent: string; // tailwind text color
  bg: string; // gradient
  image: string;
};

const CATEGORIES: Category[] = [
  {
    key: "mobile",
    label: "Smartphones",
    icon: Smartphone,
    tagline: "iPhone · Samsung Galaxy",
    description: "iPhone 13 mini to Galaxy S26 Ultra.",
    accent: "text-gold",
    bg: "from-[oklch(0.34_0.05_72)/0.4] to-[oklch(0.2_0.02_60)/0.3]",
    image: "/uploads/products/cat-smartphones.webp",
  },
  {
    key: "gaming",
    label: "Gaming Consoles",
    icon: Gamepad2,
    tagline: "PS4 · PS5",
    description: "PS4 & PS5 — 4K gaming.",
    accent: "text-amber",
    bg: "from-[oklch(0.3_0.05_52)/0.4] to-[oklch(0.19_0.02_50)/0.3]",
    image: "/uploads/products/cat-gaming.webp",
  },
  {
    key: "creator",
    label: "Cameras",
    icon: Camera,
    tagline: "Standalone cameras",
    description: "4K recording, zoom lenses.",
    accent: "text-copper",
    bg: "from-[oklch(0.28_0.05_42)/0.4] to-[oklch(0.18_0.025_40)/0.3]",
    image: "/uploads/products/cat-cameras.webp",
  },
  {
    key: "accessory",
    label: "Accessories",
    icon: Headphones,
    tagline: "Cases · Chargers · Cables",
    description: "The everyday essentials.",
    accent: "text-champagne",
    bg: "from-[oklch(0.3_0.04_84)/0.35] to-[oklch(0.2_0.015_75)/0.3]",
    image: "/uploads/products/cat-accessories.webp",
  },
];

export function CategoryExplorer({ products }: { products: Product[] }) {
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const cat = CATEGORIES[active];
  const catProducts = products
    .filter((p) => p.category === cat.key)
    .slice(0, 4);

  return (
    <section className="relative overflow-hidden py-10 sm:py-14 surface-pearl" data-tone="category">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 40% at 20% 30%, oklch(0.2 0.01 55) 0%, transparent 60%), radial-gradient(40% 30% at 80% 70%, oklch(0.84 0.14 84 / 0.06) 0%, transparent 60%)",
          }}
        />
        <div className="absolute inset-0 grain opacity-30" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* ambient gold pool behind the active panel */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 aura-gold" />

        <SectionTitle
          eyebrow="Explore the Catalog"
          title={
            <>
              Find your <span className="text-gold-gradient italic">lane.</span>
            </>
          }
        />

        {/* Category selector — horizontal scrollable pills */}
        <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {CATEGORIES.map((c, i) => {
            const Icon = c.icon;
            const isActive = i === active;
            return (
              <button
                key={c.key}
                onClick={() => setActive(i)}
                className={`group flex shrink-0 items-center gap-2.5 rounded-full border px-4 py-2.5 transition-all duration-300 ${
                  isActive
                    ? "border-gold/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                    : "border-gold/15 bg-card/40 text-champagne hover:border-gold/35 hover:text-gold-bright hover:shadow-[0_2px_14px_-8px_oklch(0.84_0.14_76/0.45)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive ? "" : "text-gold drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.3)]"
                  }`}
                />
                <span className="font-display text-sm font-medium">
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active category panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={cat.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.3fr]"
          >
            {/* LEFT: category hero — generated premium imagery behind the writing */}
            <div
              className={`relative min-h-[240px] overflow-hidden rounded-3xl border border-gold/25 shadow-luxe`}
            >
              {/* background image — generated premium shot */}
              <div className="absolute inset-0">
                <img
                  src={cat.image}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.14_0.012_55/0.92)] via-[oklch(0.14_0.012_55/0.45)] to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.012_55/0.7)] via-transparent to-transparent" />
              </div>
              {/* engraved top specular */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-champagne/45 to-transparent" />
              <div className="relative flex h-full min-h-[240px] flex-col justify-end p-5 sm:p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-gold/40 bg-gold/10 text-champagne shadow-[inset_0_1px_0_0_oklch(0.95_0.04_90/0.15),0_0_18px_-6px_oklch(0.84_0.14_76/0.35)]">
                  <cat.icon className="h-5 w-5" />
                </div>
                <div className={`font-mono text-[0.6rem] uppercase tracking-[0.35em] ${cat.accent}`}>
                  {cat.tagline}
                </div>
                <h3 className="mt-1 font-display text-3xl text-white sm:text-4xl">
                  {cat.label}
                </h3>
                <p className="mt-2 text-pretty text-sm leading-relaxed text-foreground/75">
                  {cat.description}
                </p>
                <a
                  href="#products"
                  className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-gold underline-offset-4 transition-colors hover:text-gold-bright hover:underline hover:decoration-gold/50"
                >
                  Browse all {cat.label.toLowerCase()}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* RIGHT: sample products — click any to open the product detail */}
            <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2">
              {catProducts.length > 0 ? (
                catProducts.map((p, i) => (
                  <motion.button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.08 }}
                    className="group relative cursor-pointer overflow-hidden rounded-2xl border border-gold/20 bg-card/70 p-3 text-left transition-all duration-300 hover:border-gold/50 hover:bg-gold/[0.04] hover:shadow-[0_10px_32px_-12px_oklch(0.84_0.14_76/0.5)] active:scale-95"
                  >
                    <div className="relative mb-3 aspect-square overflow-hidden rounded-xl">
                      {p.image && (
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                          loading="lazy"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      {/* inner image ring */}
                      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_oklch(0.84_0.14_76/0.12)]" />
                      {/* hover hint */}
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="flex items-center gap-1 rounded-full bg-gradient-to-b from-gold-bright to-amber px-3 py-1.5 text-[0.6rem] font-semibold text-[oklch(0.14_0.02_55)] shadow-[0_4px_14px_-4px_oklch(0.7_0.16_58/0.6)]">
                          <ArrowUpRight className="h-3 w-3" />
                          View
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-[0.5rem] uppercase tracking-widest text-champagne/60">
                      {p.brand}
                    </div>
                    <h4 className="truncate font-display text-xs text-foreground sm:text-sm">
                      {p.name}
                    </h4>
                    <div className="mt-1 font-mono text-xs font-semibold tabular-nums tracking-wide text-champagne">
                      {formatETB(p.price)}
                    </div>
                  </motion.button>
                ))
              ) : (
                <div className="col-span-2 flex h-full items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    Products loading… check the full library.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Product quick view — opens when a sample product is clicked */}
      <AnimatePresence>
        {selected && (
          <ProductQuickView key={selected.id} product={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </section>
  );
}
