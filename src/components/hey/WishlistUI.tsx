"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Heart, X, ShoppingBag, Trash2, Instagram } from "lucide-react";
import { useWishlistStore } from "@/lib/wishlist-store";
import { formatETB, BRAND } from "@/lib/brand";
import type { Product } from "@/lib/types";

/** Floating wishlist button — bottom-left, shows count badge. */
export function WishlistButton() {
  const { items, setOpen } = useWishlistStore();

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.8 }}
      onClick={() => setOpen(true)}
      className="hide-on-dock group fixed bottom-6 left-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--gold-hairline)] bg-card/95 text-[oklch(0.7_0.2_25)] backdrop-blur-md transition-all duration-300 hover:border-[oklch(0.62_0.22_25)]/60 hover:bg-[oklch(0.62_0.22_25)] hover:text-white"
      aria-label={`Wishlist (${items.length} items)`}
    >
      <Heart className={`h-5 w-5 ${items.length > 0 ? "fill-current" : ""}`} />
      {items.length > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[oklch(0.62_0.22_25)] px-1 text-[0.6rem] font-bold text-white">
          {items.length}
        </span>
      )}
    </motion.button>
  );
}

/** Wishlist slide-over panel — shows saved products with quick actions. */
export function WishlistPanel({
  onOpenProduct,
}: {
  onOpenProduct: (p: Product) => void;
}) {
  const { items, isOpen, setOpen, remove, clear } = useWishlistStore();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[88]"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-[var(--gold-hairline)] bg-card/95 grain shadow-[-24px_0_60px_-24px_oklch(0_0_0/0.7)] backdrop-blur-md backdrop-saturate-150"
          >
            {/* header */}
            <div className="relative flex items-center justify-between border-b border-gold/25 p-5">
              {/* gold header rule */}
              <div aria-hidden className="divider-gold absolute inset-x-0 bottom-0" />
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold shadow-[0_0_16px_-6px_oklch(0.84_0.14_76/0.5)]">
                  <Heart className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-display text-lg text-foreground">Wishlist</h3>
                  <p className="font-mono text-[0.6rem] uppercase tracking-[0.25em] tabular-nums text-gold/80">
                    {items.length} saved {items.length === 1 ? "item" : "items"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold"
                aria-label="Close wishlist"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* items */}
            <div className="flex-1 overflow-y-auto scroll-luxe p-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/35 bg-gold/10 shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.45)]">
                    <Heart className="h-7 w-7 text-gold-bright" />
                  </div>
                  <p className="text-foreground">Your wishlist is empty.</p>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Tap the heart icon on any product to save it here for later.
                  </p>
                  <button
                    onClick={() => setOpen(false)}
                    className="btn-gold mt-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                  >
                    Browse products
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {items.map((p, i) => (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 30 }}
                      transition={{ delay: i * 0.04 }}
                      className="group flex items-center gap-3 rounded-2xl border border-gold/20 bg-card/70 p-3 transition-all duration-300 hover:border-gold/45 hover:shadow-[0_0_20px_-10px_oklch(0.84_0.14_76/0.5)]"
                    >
                      <button
                        onClick={() => {
                          onOpenProduct(p);
                          setOpen(false);
                        }}
                        className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gold/25"
                      >
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-full w-full object-cover transition-transform group-hover:scale-110"
                          />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        {p.brand && (
                          <div className="font-mono text-[0.55rem] uppercase tracking-widest text-gold/75">
                            {p.brand}
                          </div>
                        )}
                        <h4 className="truncate font-display text-sm text-foreground">
                          {p.name}
                        </h4>
                        <div className="mt-1 text-sm font-semibold tabular-nums text-gold">
                          {formatETB(p.price)}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1.5">
                        <a
                          href={BRAND.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/10 text-gold transition-all duration-300 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_2px_14px_-5px_oklch(0.84_0.14_76/0.65)]"
                          aria-label={`Order ${p.name} via Instagram DM`}
                          title="Order via Instagram DM"
                        >
                          <Instagram className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => remove(p.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/25 text-muted-foreground transition-colors hover:bg-[oklch(0.62_0.22_25)]/20 hover:text-[oklch(0.7_0.2_25)]"
                          aria-label={`Remove ${p.name} from wishlist`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* footer */}
            {items.length > 0 && (
              <div className="border-t border-gold/25 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.25em] tabular-nums text-gold/75">
                    {items.length} {items.length === 1 ? "item" : "items"} saved
                  </span>
                  <button
                    onClick={clear}
                    className="flex items-center gap-1.5 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground transition-colors hover:text-[oklch(0.7_0.2_25)]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear all
                  </button>
                </div>
                <a
                  href={BRAND.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-gold flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" />
                    Order all via Instagram DM
                  </span>
                  <span
                    aria-hidden
                    className="absolute inset-0 animate-shimmer motion-reduce:animate-none"
                  />
                </a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
