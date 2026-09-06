"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Clock, X } from "lucide-react";
import { useState } from "react";
import { useRecentStore } from "@/lib/recent-store";
import type { Product } from "@/lib/types";
import { ConnectedProductCard } from "@/components/hey/ProductCard";
import { ProductQuickView } from "@/components/hey/ProductQuickView";

/** Recently-viewed products strip — appears once the user has opened 2+ products. */
export function RecentlyViewed() {
  const { items, clear } = useRecentStore();
  const [active, setActive] = useState<Product | null>(null);

  return (
    <AnimatePresence>
      {items.length >= 2 && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="relative overflow-hidden border-y border-border" data-tone="recent"
        >
          <div className="absolute inset-0 surface-obsidian" />
          {/* ambient gold radiance + top gold hairline — jewelry-case light */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_0%,oklch(0.78_0.13_84/0.07),transparent_60%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent"
          />
          <div className="pointer-events-none absolute inset-0 grain" />

          <div className="relative mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-gold drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.4)]" />
                <h3 className="font-display text-lg text-foreground sm:text-xl">
                  Recently <span className="text-gold-gradient italic">viewed.</span>
                </h3>
              </div>
              <button
                onClick={clear}
                className="flex items-center gap-1.5 rounded-full border border-gold/25 px-3 py-1.5 font-mono text-[0.55rem] uppercase tracking-widest text-gold/80 transition-all duration-300 hover:border-gold/50 hover:text-gold hover:shadow-[0_0_14px_-6px_oklch(0.84_0.14_76/0.5)]"
              >
                Clear
                <X className="h-3 w-3" />
              </button>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {items.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="w-[180px] shrink-0 sm:w-[200px]"
                >
                  <ConnectedProductCard product={p} onOpen={setActive} compact />
                </motion.div>
              ))}
            </div>
          </div>

          <ProductQuickView product={active} onClose={() => setActive(null)} />
        </motion.section>
      )}
    </AnimatePresence>
  );
}
