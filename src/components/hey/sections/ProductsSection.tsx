"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ShoppingBag, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { SectionTitle, Reveal } from "@/components/hey/primitives";
import { ConnectedProductCard } from "@/components/hey/ProductCard";
import { ProductQuickView } from "@/components/hey/ProductQuickView";
import { MagneticButton } from "@/components/hey/MagneticButton";
import { AddProductModal } from "@/components/hey/AddProductModal";

export function ProductsSection({ products }: { products: Product[] }) {
  const [active, setActive] = useState<Product | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [liveProducts, setLiveProducts] = useState<Product[]>(products);

  // Keep liveProducts in sync when the parent passes new products
  // (e.g. after a bootstrap refetch), but don't lose locally-added ones.
  const allProducts = liveProducts.length >= products.length ? liveProducts : products;

  // Two marquee rows — opposite directions, compact cards.
  const row1 = allProducts.slice(0, Math.ceil(allProducts.length / 2));
  const row2 = allProducts.slice(Math.ceil(allProducts.length / 2));

  function handleAdded(product: Product) {
    setLiveProducts((prev) => [product, ...(prev.length >= products.length ? prev : products)]);
  }

  return (
    <section id="products" className="relative isolate overflow-hidden py-16 sm:py-24 surface-architectural" data-tone="products">
      {/* ambient background — multi-hue jewel bloom (gold-dominant) */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-0 h-96 w-96 -translate-x-1/2 rounded-full aura-jewel blur-[110px]" />
      </div>

      {/* Hidden "Add product" button — top-right of the section header area.
          Small, 45% opacity, doesn't overlap anything. One click → password
          prompt → add-product form with image upload. */}
      <button
        onClick={() => setAddOpen(true)}
        className="absolute right-5 top-20 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 bg-card/80 text-gold opacity-45 backdrop-blur-md transition-all hover:opacity-100 hover:border-gold hover:bg-gold hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_4px_18px_-6px_oklch(0.84_0.14_76/0.7)] sm:right-8"
        aria-label="Add new product"
        title="Add product"
      >
        <Plus className="h-4 w-4" />
      </button>

      <div className="mx-auto mb-14 max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionTitle
            index="03 — Catalog"
            eyebrow="Original Devices"
            title={
              <>
                The shelf, <span className="text-gold-gradient italic">reimagined.</span>
              </>
            }
            subtitle="iPhones, Samsung Galaxies, PS5 consoles and more — every price published weekly. Drag through the catalog, then open the full library."
          />
        </Reveal>
      </div>

      {/* Marquee rows — framed like a jeweller's display case */}
      <div className="relative flex flex-col gap-4">
        <div className="pointer-events-none absolute -top-4 left-6 right-6 divider-gold sm:left-12 sm:right-12" />
        <div className="pointer-events-none absolute -bottom-4 left-6 right-6 divider-gold sm:left-12 sm:right-12" />
        {/* warm gold-tinted edge fades */}
        <div className="absolute inset-y-0 left-0 z-10 w-24 bg-[linear-gradient(to_right,oklch(0.84_0.14_76/0.12),transparent),linear-gradient(to_right,var(--background),transparent)] sm:w-40" />
        <div className="absolute inset-y-0 right-0 z-10 w-24 bg-[linear-gradient(to_left,oklch(0.84_0.14_76/0.12),transparent),linear-gradient(to_left,var(--background),transparent)] sm:w-40" />

        <div className="flex w-max gap-4 animate-marquee-x">
          {[...row1, ...row1].map((p, i) => (
            <div key={i} className="w-[200px] shrink-0 sm:w-[230px]">
              <ConnectedProductCard product={p} onOpen={setActive} compact />
            </div>
          ))}
        </div>
        <div className="flex w-max gap-4 animate-marquee-x-rev">
          {[...row2, ...row2].map((p, i) => (
            <div key={i} className="w-[200px] shrink-0 sm:w-[230px]">
              <ConnectedProductCard product={p} onOpen={setActive} compact />
            </div>
          ))}
        </div>
      </div>

      {/* View all CTA — opens the Products sub-page via a global event.
          MobileAppShell listens for `hey:set-tab` and switches to the
          Products tab. The Product Library (ProductBrowseOverlay) is now
          ONLY accessible from within that sub-page (via its search button),
          not from this home-page section. */}
      <div className="mt-14 flex justify-center px-5">
        <MagneticButton
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("hey:set-tab", { detail: "products" })
            );
          }}
          className="group relative overflow-hidden rounded-full bg-[linear-gradient(180deg,oklch(0.88_0.11_78)_0%,oklch(0.78_0.15_68)_45%,oklch(0.68_0.16_55)_100%)] px-8 py-4 text-sm font-semibold text-[oklch(0.14_0.02_55)] shadow-gold-deep transition-shadow duration-300 hover:shadow-[0_0_0_1px_oklch(0.94_0.05_86/0.75),0_8px_24px_-6px_oklch(0.74_0.16_60/0.6),0_26px_60px_-16px_oklch(0.78_0.15_70/0.75)]"
        >
          <span className="relative z-10 flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" />
            View All Products
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
          <span className="absolute inset-0 animate-shimmer" />
        </MagneticButton>
      </div>

      <AnimatePresence>
        {active && (
          <ProductQuickView key={active.id} product={active} onClose={() => setActive(null)} />
        )}
      </AnimatePresence>

      {/* Add product modal — password → form → POST /api/admin/products */}
      <AddProductModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={handleAdded}
      />
    </section>
  );
}
