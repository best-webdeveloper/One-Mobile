"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import {
  X,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  ArrowDownUp,
  ArrowLeft,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { ConnectedProductCard as ProductCard } from "@/components/hey/ProductCard";
import { formatETB } from "@/lib/brand";
import { useAllProducts } from "@/hooks/use-all-products";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "mobile", label: "Mobile" },
  { key: "computer", label: "Computer" },
  { key: "creator", label: "Creator" },
  { key: "accessory", label: "Accessory" },
];

const SUB_BRANDS = [
  { key: "all", label: "All Brands" },
  { key: "Hey Mobile", label: "Hey Mobile" },
  { key: "Hey Computer", label: "Hey Computer" },
  { key: "Hey Premium", label: "Hey Premium" },
];

const SORTS = [
  { key: "order", label: "Curated" },
  { key: "price-asc", label: "Price ↑" },
  { key: "price-desc", label: "Price ↓" },
  { key: "newest", label: "Newest" },
];

export function ProductBrowseOverlay({
  open,
  onClose,
  products,
  onOpenProduct,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  onOpenProduct: (p: Product) => void;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [subBrand, setSubBrand] = useState("all");
  const [sort, setSort] = useState("order");

  // The bootstrap endpoint only sends a curated subset (~60 items) to keep
  // the initial page load fast. When this overlay opens we lazily fetch
  // the FULL catalog (1000+ items) so the user can browse/search/filter
  // everything. The result is cached module-level so the second open is
  // instant.
  const fullList = useAllProducts(open);
  // Fall back to the curated list while the full list is loading so the
  // overlay is never empty — the user can start scrolling immediately.
  const allProducts = fullList ?? products;

  const priceCeiling = useMemo(
    () => Math.max(...allProducts.map((p) => p.price), 100000),
    [allProducts]
  );
  const [maxPrice, setMaxPrice] = useState<number>(priceCeiling);
  const [showFilters, setShowFilters] = useState(false);

  // Keep the max-price slider in sync with the (possibly larger) full list
  // once it arrives, but only if the user hasn't moved it yet.
  useEffect(() => {
     
    setMaxPrice((cur) => {
      // If user has lowered the slider below the new ceiling, leave it.
      if (cur < priceCeiling && cur > 0) return cur;
      return priceCeiling;
    });
  }, [priceCeiling]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let list = allProducts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (subBrand !== "all" && p.subBrand !== subBrand) return false;
      if (maxPrice !== null && p.price > maxPrice) return false;
      if (ql) {
        const hay = `${p.name} ${p.brand ?? ""} ${p.tags ?? ""} ${
          p.description ?? ""
        } ${p.features ?? ""} ${p.category} ${p.subBrand ?? ""}`.toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
    list = [...list];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "newest")
      list.sort((a, b) => (b.id > a.id ? 1 : -1));
    return list;
  }, [allProducts, q, category, subBrand, sort, maxPrice]);

  // Portal to document.body so the overlay escapes any ancestor stacking
  // contexts and always sits above the fixed top nav.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[105] flex flex-col bg-background"
        >
          {/* ambient gold pool behind the library — kept below all content */}
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(85%_55%_at_50%_0%,oklch(0.84_0.14_76/0.09),transparent_72%)]" />
          {/* FULL-SCREEN sub-page header — at the very top of the viewport
              (with safe-area padding for mobile notches). The overlay sits
              at z-[105] which is ABOVE the top nav (z-50), so the nav is
              completely hidden behind this full-screen sub-page. The EXIT
              button is at the top-right, fully visible, never covered. */}
          <div className="sticky top-0 z-20 border-b border-gold/25 bg-background/95 px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-md backdrop-saturate-150 sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={onClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 text-foreground transition-all duration-300 hover:border-gold/60 hover:text-gold hover:shadow-[0_0_18px_-6px_oklch(0.84_0.14_76/0.5)]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <LayoutGrid className="h-5 w-5 shrink-0 text-gold drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.4)]" />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base text-foreground sm:text-lg">
                    Product Library
                  </h3>
                  <p className="font-mono text-[0.55rem] uppercase tracking-[0.25em] tabular-nums text-gold/80 sm:text-[0.6rem]">
                    {filtered.length} of {allProducts.length} devices
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="btn-gold flex h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold"
                aria-label="Close library"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <X className="h-5 w-5" strokeWidth={2.5} />
                  <span>EXIT</span>
                </span>
                <span className="absolute inset-0 animate-shimmer" aria-hidden="true" />
              </button>
            </div>

            {/* Search + filter toggle — inline below the header to save vertical space */}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/60" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search devices, brands, features…"
                  className="w-full rounded-full border border-gold/25 bg-card/50 py-2.5 pl-11 pr-4 text-sm text-foreground transition-colors duration-300 placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/20"
                />
              </div>
              <button
                onClick={() => setShowFilters((s) => !s)}
                className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  showFilters
                    ? "border-gold/50 bg-gold/10 text-gold shadow-[0_0_16px_-6px_oklch(0.84_0.14_76/0.5)]"
                    : "border-gold/25 bg-card/40 text-foreground hover:border-gold/45 hover:text-champagne"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
            </div>

            {/* Filters panel — collapsible */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1.5 block font-mono text-[0.55rem] uppercase tracking-widest text-gold/80">
                        Category
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => setCategory(c.key)}
                            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-300 ${
                              category === c.key
                                ? "border border-gold/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                                : "border border-gold/20 text-muted-foreground hover:border-gold/40 hover:text-foreground"
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[0.55rem] uppercase tracking-widest text-gold/80">
                        Sub-Brand
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {SUB_BRANDS.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => setSubBrand(c.key)}
                            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-300 ${
                              subBrand === c.key
                                ? "border border-gold/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                                : "border border-gold/20 text-muted-foreground hover:border-gold/40 hover:text-foreground"
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[0.55rem] uppercase tracking-widest text-gold/80">
                        Max Price
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={priceCeiling}
                        step={1000}
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(Number(e.target.value))}
                        className="w-full accent-gold"
                      />
                      <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-champagne">
                        ≤ {formatETB(maxPrice)}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[0.55rem] uppercase tracking-widest text-gold/80">
                        Sort
                      </label>
                      <div className="flex items-center gap-2">
                        <ArrowDownUp className="h-4 w-4 text-muted-foreground" />
                        <select
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                          className="flex-1 rounded-full border border-gold/25 bg-card/50 px-3 py-2 text-xs text-foreground transition-colors duration-300 focus:border-gold/60 focus:outline-none"
                        >
                          {SORTS.map((s) => (
                            <option key={s.key} value={s.key} className="bg-card">
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Grid — scrollable area below the sticky header */}
          <div className="flex-1 overflow-y-auto scroll-luxe px-5 py-6 sm:px-8">
            {filtered.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Search className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-foreground">No devices match your search.</p>
                <button
                  onClick={() => {
                    setQ("");
                    setCategory("all");
                    setSubBrand("all");
                    setMaxPrice(priceCeiling);
                  }}
                  className="text-sm text-gold underline-offset-4 transition-colors hover:text-gold-bright hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      contentVisibility: "auto",
                      containIntrinsicSize: "320px",
                    }}
                  >
                    <ProductCard
                      product={p}
                      onOpen={onOpenProduct}
                      compact
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* film grain — sits over the grid, below the sticky header */}
          <div className="pointer-events-none absolute inset-0 grain" />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
