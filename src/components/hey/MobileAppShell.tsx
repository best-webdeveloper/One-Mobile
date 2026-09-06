"use client";

import { useState, useEffect } from "react";
import type { Product, Offer } from "@/lib/types";
import { BottomNav, type MobileTab } from "@/components/hey/BottomNav";
import { SlidySection } from "@/components/hey/sections/SlidySection";
import { ProductBrowseOverlay } from "@/components/hey/overlays/ProductBrowseOverlay";
import { ProductQuickView } from "@/components/hey/ProductQuickView";
import { Search, SlidersHorizontal, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAllProducts } from "@/hooks/use-all-products";

/**
 * MobileAppShell — wraps the main page content and adds a bottom navigation
 * bar that switches between Home, Products, and Slidy (Explore) views on mobile.
 * On desktop, the bottom nav is hidden and the main content shows as-is.
 *
 * The Products and Slidy tabs need the FULL catalog (1000+ items). Bootstrap
 * only ships a curated subset, so we lazily fetch the full list whenever the
 * user navigates to one of those tabs.
 */
export function MobileAppShell({
  children,
  products,
  offers,
}: {
  children: React.ReactNode;
  products: Product[];
  offers: Offer[];
}) {
  const [tab, setTab] = useState<MobileTab>("home");
  const [browseOpen, setBrowseOpen] = useState(false);
  const [active, setActive] = useState<Product | null>(null);

  // Fetch the full catalog when the user opens a tab that needs it.
  const fullList = useAllProducts(tab !== "home");
  const allProducts = fullList ?? products;

  // When a product is open from the Products sub-page and the user switches
  // to the Home tab via the bottom nav, the ProductQuickView should remain
  // visible. We don't reset body overflow here anymore — the QuickView's own
  // useEffect manages body scroll lock, and resetting it here would unlock
  // scroll while the QuickView is still open (race condition).
  useEffect(() => {
    if (tab === "home" && !active) {
      document.body.style.overflow = "";
    }
  }, [tab, active]);

  // Listen for desktop nav button events (Home, Explore, Products)
  useEffect(() => {
    const onSetTab = (e: Event) => {
      const detail = (e as CustomEvent).detail as MobileTab;
      if (detail === "home" || detail === "products" || detail === "slidy") {
        setTab(detail);
        // On desktop, scroll to top when switching to home
        if (detail === "home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    };
    window.addEventListener("hey:set-tab", onSetTab as EventListener);
    return () => window.removeEventListener("hey:set-tab", onSetTab as EventListener);
  }, []);

  return (
    <>
      {/* Home tab — the main scrolling page (always rendered, hidden when not active on mobile) */}
      <div className={tab === "home" ? "block" : "hidden lg:block"}>
        {children}
      </div>

      {/* Products tab — full-screen browse overlay (mobile only).
          z-[35] is below the browse overlays (z-105) and ProductQuickView
          (z-100) but above the home page content. The nav (z-50) sits
          above this tab, so we use mt-16 to clear it. */}
      <AnimatePresence>
        {tab === "products" && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[35] bg-background pb-20"
          >
            {/* Products header — clears the fixed top nav (h-16 = 64px) */}
            <div className="sticky top-0 z-10 mt-16 border-b border-[var(--gold-hairline)] bg-background/85 px-5 py-3 backdrop-blur-md backdrop-saturate-150">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setTab("home")}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--gold-hairline)] text-foreground transition-colors hover:bg-gold/15 hover:text-gold"
                  aria-label="Back to home"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="flex flex-col leading-tight">
                  <h2 className="font-display text-base text-foreground">Products</h2>
                  <span className="font-mono text-[0.5rem] uppercase tracking-widest text-champagne/80">
                    {allProducts.length} devices
                  </span>
                </div>
              </div>

              {/* Search + filter inline (replaces the second header row to save space) */}
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => setBrowseOpen(true)}
                  className="flex flex-1 items-center gap-2 rounded-full border border-[var(--gold-hairline)] bg-card/40 px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:border-gold/40 hover:text-foreground"
                >
                  <Search className="h-4 w-4" />
                  Search devices, brands…
                </button>
                <button
                  onClick={() => setBrowseOpen(true)}
                  className="flex items-center justify-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-2.5 text-xs font-medium text-gold transition-colors hover:bg-gold hover:text-[oklch(0.14_0.02_55)]"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filter
                </button>
              </div>
            </div>

            {/* Product grid — 3 columns on mobile, 4 on tablet, 5 on desktop.
                Uses content-visibility:auto on each card for smooth scrolling. */}
            <div className="h-[calc(100svh-200px)] overflow-y-auto scroll-luxe p-3 sm:p-4">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
                {allProducts.map((p) => (
                  <ProductCardLite key={p.id} product={p} onOpen={() => setActive(p)} />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slidy (Explore) tab — 2D swipeable grid (mobile only) */}
      <AnimatePresence>
        {tab === "slidy" && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[35] bg-background"
          >
            <SlidySection products={allProducts} offers={offers} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product browse overlay (search/filter) */}
      <ProductBrowseOverlay
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        products={allProducts}
        onOpenProduct={setActive}
      />

      {/* Quick view — wrapped in AnimatePresence for proper mount/unmount */}
      <AnimatePresence>
        {active && (
          <ProductQuickView key={active.id} product={active} onClose={() => setActive(null)} />
        )}
      </AnimatePresence>

      {/* Bottom navigation — mobile only */}
      <BottomNav active={tab} onChange={setTab} />
    </>
  );
}

/** Lightweight product card for the Products tab grid. */
function ProductCardLite({
  product,
  onOpen,
}: {
  product: Product;
  onOpen: () => void;
}) {
  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  return (
    <button
      onClick={onOpen}
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "180px",
      }}
      className="group relative overflow-hidden rounded-xl border border-gold/15 bg-card text-left shadow-luxe transition-[border-color,box-shadow] duration-500 hover:border-gold/40 hover:shadow-[0_0_0_1px_oklch(0.84_0.14_76/0.25),0_4px_14px_-4px_oklch(0.7_0.16_58/0.4),0_22px_55px_-18px_oklch(0.78_0.15_70/0.5)] active:scale-95"
    >
      <div className="relative aspect-square overflow-hidden">
        {product.image && (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            loading="lazy"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        {/* warm gold ambience on hover (matches main ProductCard) */}
        <div className="absolute inset-0 bg-gradient-to-br from-gold/0 via-transparent to-amber/0 opacity-0 mix-blend-soft-light transition-opacity duration-700 group-hover:from-gold/25 group-hover:to-amber/15 group-hover:opacity-100" />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_oklch(0.95_0.04_90/0.15),inset_0_0_0_1px_oklch(0.84_0.14_76/0.14)]" />
        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
            <span className="rotate-[-8deg] rounded border border-[oklch(0.62_0.22_25)] px-1.5 py-0.5 font-mono text-[0.45rem] font-bold uppercase tracking-widest text-[oklch(0.75_0.22_25)]">
              Sold
            </span>
          </div>
        )}
        {hasDiscount && (
          <div className="absolute right-1.5 top-1.5 rounded-full bg-[oklch(0.62_0.22_25)] px-1 py-0.5 font-mono text-[0.45rem] font-bold text-white">
            -{Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)}%
          </div>
        )}
        {product.subBrand && (
          <div className="absolute left-1.5 top-1.5 rounded-full border border-gold/25 bg-card/80 px-1 py-0.5 font-mono text-[0.35rem] uppercase tracking-widest text-gold backdrop-blur-sm">
            {product.subBrand}
          </div>
        )}
      </div>
      <div className="p-2">
        <h3 className="line-clamp-1 font-display text-[0.65rem] leading-tight text-foreground">{product.name}</h3>
        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="font-mono text-[0.65rem] font-semibold tabular-nums tracking-[0.06em] text-champagne">
            {new Intl.NumberFormat("en-US").format(product.price)}
          </span>
          <span className="text-[0.4rem] text-muted-foreground">ETB</span>
          {hasDiscount && (
            <span className="text-[0.45rem] text-muted-foreground line-through">
              {new Intl.NumberFormat("en-US").format(product.oldPrice!)}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
