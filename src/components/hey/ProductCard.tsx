"use client";

import type { Product } from "@/lib/types";
import { formatETB } from "@/lib/brand";
import { imgUrl } from "@/lib/img";
import { motion } from "framer-motion";
import { ArrowUpRight, GitCompare, Heart } from "lucide-react";
import { useRef, useState } from "react";
import { useCompareStore } from "@/lib/compare-store";
import { useWishlistStore } from "@/lib/wishlist-store";

/* Category accents — all within the warm luxury-metal family. */
const categoryAccent: Record<string, string> = {
  mobile: "text-gold",
  computer: "text-champagne",
  premium: "text-gold-bright",
  accessory: "text-amber",
  creator: "text-copper",
};

export function ProductCard({
  product,
  onOpen,
  onCompare,
  onWishlist,
  compared = false,
  wished = false,
  compact = false,
}: {
  product: Product;
  onOpen?: (p: Product) => void;
  onCompare?: (p: Product) => void;
  onWishlist?: (p: Product) => void;
  compared?: boolean;
  wished?: boolean;
  compact?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const proxiedImage = product.image ? imgUrl(product.image) : "";

  return (
    <div className="group relative">
      <motion.button
        ref={ref}
        type="button"
        onMouseMove={onMove}
        onClick={() => onOpen?.(product)}
        whileHover={{ y: -3 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="block w-full overflow-hidden rounded-2xl border border-gold/15 bg-card text-left shadow-luxe transition-[border-color,box-shadow] duration-500 group-hover:border-gold/40 group-hover:shadow-[0_0_0_1px_oklch(0.84_0.14_76/0.25),0_4px_14px_-4px_oklch(0.7_0.16_58/0.4),0_22px_55px_-18px_oklch(0.78_0.15_70/0.5)]"
      >
        {/* warm metallic wash over the card top */}
        <div className="pointer-events-none absolute inset-0 z-[5] bg-[linear-gradient(180deg,oklch(0.84_0.14_76/0.05),transparent_42%)]" />

        {/* cursor-following spotlight */}
        <div
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), oklch(0.84 0.14 84 / 0.12), transparent 70%)",
          }}
        />

        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          {/* Loading shimmer — shown until image loads */}
          {proxiedImage && !imgLoaded && !imgError && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-muted/50 to-muted" />
          )}

          {proxiedImage && !imgError ? (
            <img
              src={proxiedImage}
              alt={product.name}
              // First 6 cards load eagerly (above the fold), rest lazy-load.
              // fetchpriority="high" on the first few speeds up LCP.
              loading={product.order <= 6 ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] ${
                imgLoaded ? "opacity-100 blur-0" : "opacity-0 blur-sm"
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground text-xs">
              {imgError ? "Image unavailable" : "No image"}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          {/* Gold ambience that blooms on hover */}
          <div className="absolute inset-0 bg-gradient-to-br from-gold/0 via-transparent to-amber/0 opacity-0 mix-blend-soft-light transition-opacity duration-700 group-hover:from-gold/25 group-hover:to-amber/15 group-hover:opacity-100" />
          {/* inner image ring + top light */}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_oklch(0.95_0.04_90/0.15),inset_0_0_0_1px_oklch(0.84_0.14_76/0.14)]" />

          {/* SOLD stamp */}
          {!product.inStock && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
              <span className="rotate-[-8deg] rounded-md border-2 border-[oklch(0.62_0.22_25)] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[oklch(0.75_0.22_25)]">
                Sold Out
              </span>
            </div>
          )}

          {/* category chip */}
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span
              className={`rounded-full border border-gold/25 bg-card/80 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-widest backdrop-blur-sm ${
                categoryAccent[product.category] ?? "text-gold"
              }`}
            >
              {product.subBrand ?? product.category}
            </span>
          </div>

          {/* hover arrow */}
          <div className="absolute right-3 top-3 flex h-7 w-7 translate-y-[-6px] items-center justify-center rounded-full bg-gradient-to-b from-gold-bright to-amber text-[oklch(0.14_0.02_55)] shadow-[0_4px_14px_-4px_oklch(0.7_0.16_58/0.6)] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="h-4 w-4" />
          </div>

          {product.oldPrice && (
            <div className="absolute bottom-3 left-3 rounded-full bg-[oklch(0.62_0.22_25)] px-2 py-0.5 font-mono text-[0.6rem] font-bold text-white">
              -
              {Math.round(
                ((product.oldPrice - product.price) / product.oldPrice) * 100
              )}
              %
            </div>
          )}
        </div>

        <div className="relative z-10 p-3.5">
          {product.brand && (
            <div className="mb-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground">
              {product.brand}
            </div>
          )}
          <h3
            className={`font-display font-medium leading-tight text-foreground ${
              compact ? "text-sm" : "text-base"
            }`}
          >
            {product.name}
          </h3>
          {/* Receipt-style price tag */}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex flex-col">
              <span className="font-mono text-[0.45rem] uppercase tracking-widest text-champagne/70">
                ORIGIN: Genuine
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-semibold tabular-nums text-champagne">
                  {formatETB(product.price)}
                </span>
                {product.oldPrice && (
                  <span className="text-[0.65rem] text-muted-foreground line-through decoration-[oklch(0.62_0.22_25)]/60">
                    {formatETB(product.oldPrice)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[0.45rem] uppercase tracking-widest">
            <span style={{ color: "var(--gold)" }}>Original</span>
            <span style={{ color: "var(--foreground)" }}>Only</span>
            <span className="inline-block rounded-sm border border-gold/25 px-1 py-px text-gold/80">
              ✓
            </span>
          </div>

          {/* Stock line — pulsing availability dot for in-stock devices */}
          <div className="mt-2.5 flex items-center gap-2 border-t border-gold/15 pt-2 font-mono text-[0.5rem] uppercase tracking-[0.18em]">
            {product.inStock ? (
              <>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
                </span>
                <span className="text-muted-foreground">In stock · Trade-in OK</span>
              </>
            ) : (
              <span className="text-muted-foreground/60">Sold — ask for the next drop</span>
            )}
          </div>
        </div>
      </motion.button>

      {/* Wishlist heart — top-right of image */}
      {onWishlist && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onWishlist(product);
          }}
          className={`absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-all ${
            wished
              ? "border-[oklch(0.62_0.22_25)] bg-[oklch(0.62_0.22_25)] text-white opacity-100"
              : "border-gold/25 bg-card/80 text-gold-bright opacity-0 hover:border-gold/60 hover:bg-gold hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_4px_16px_-6px_oklch(0.84_0.14_76/0.7)] group-hover:opacity-100"
          }`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          title={wished ? "Remove from wishlist" : "Save"}
        >
          <Heart className={`h-3.5 w-3.5 ${wished ? "fill-current" : ""}`} />
        </button>
      )}

      {/* Compare toggle — bottom-right, separate button to avoid nested-button invalid HTML */}
      {onCompare && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCompare(product);
          }}
          className={`absolute bottom-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-all ${
            compared
              ? "border-gold bg-gradient-to-b from-gold-bright to-amber text-[oklch(0.14_0.02_55)] shadow-[0_4px_14px_-4px_oklch(0.7_0.16_58/0.6)] opacity-100"
              : "border-gold/25 bg-card/80 text-gold-bright opacity-0 hover:border-gold/60 hover:bg-gold hover:text-[oklch(0.14_0.02_55)] group-hover:opacity-100"
          }`}
          aria-label={compared ? "Remove from comparison" : "Add to comparison"}
          title={compared ? "Remove from comparison" : "Compare"}
        >
          <GitCompare className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/** ProductCard auto-connected to the comparison + wishlist stores. */
export function ConnectedProductCard({
  product,
  onOpen,
  compact = false,
}: {
  product: Product;
  onOpen?: (p: Product) => void;
  compact?: boolean;
}) {
  const toggleCompare = useCompareStore((s) => s.toggle);
  const compared = useCompareStore((s) =>
    s.items.some((i) => i.id === product.id)
  );
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const wished = useWishlistStore((s) =>
    s.items.some((i) => i.id === product.id)
  );
  return (
    <ProductCard
      product={product}
      onOpen={onOpen}
      onCompare={toggleCompare}
      compared={compared}
      onWishlist={toggleWishlist}
      wished={wished}
      compact={compact}
    />
  );
}
