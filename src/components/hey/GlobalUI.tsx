"use client";

import { useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import type { Product } from "@/lib/types";
import { CommandPalette } from "@/components/hey/CommandPalette";
import { ProductQuickView } from "@/components/hey/ProductQuickView";
import { ScrollProgress } from "@/components/hey/ScrollProgress";
import { CompareBar, CompareOverlay } from "@/components/hey/CompareUI";
import { WishlistButton, WishlistPanel } from "@/components/hey/WishlistUI";
import { CookieConsent } from "@/components/hey/CookieConsent";
import { ShortcutHelp } from "@/components/hey/ShortcutHelp";
import { ContactDock } from "@/components/hey/ContactDock";
import { FontSizeToggle } from "@/components/hey/FontSizeToggle";
import { useWishlistStore } from "@/lib/wishlist-store";

/**
 * Global UI pieces.
 *
 * The golden UtilityDock FAB has been removed. Trigger buttons now live in
 * the top Nav (search + wishlist) on mobile and remain accessible via ⌘K /
 * the hamburger drawer. The individual floating trigger buttons are kept
 * mounted in the DOM but visually hidden via `.hide-on-dock` CSS — their
 * panels are still driven programmatically by Nav.
 */
export function GlobalUI({
  products,
  onProductSaved,
}: {
  products: Product[];
  /**
   * Called after the inline editor saves a product (from any quick view
   * mounted under GlobalUI — search palette, wishlist, compare, etc.).
   * The parent (HomeClient) uses this to refresh the central data +
   * bust caches + update the wishlist/compare/recent stores in place.
   */
  onProductSaved?: (updated: Product) => void;
}) {
  const [active, setActive] = useState<Product | null>(null);
  const [showBackTop, setShowBackTop] = useState(false);

  const wishlistCount = useWishlistStore((s) => s.items.length);
  // Use wishlistCount in an aria-label below so the value is live for AT
  void wishlistCount;

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 800);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <ScrollProgress />
      <CookieConsent />
      <ContactDock />
      <FontSizeToggle />

      {/* Panels — trigger buttons hidden via .hide-on-dock, triggered from Nav */}
      <CommandPalette products={products} onOpenProduct={setActive} />
      <WishlistButton />
      <WishlistPanel onOpenProduct={setActive} />
      <CompareBar />
      <CompareOverlay />
      <AnimatePresence>
        {active && (
          <ProductQuickView
            key={active.id}
            product={active}
            onClose={() => setActive(null)}
            onRefresh={onProductSaved}
          />
        )}
      </AnimatePresence>
      <ShortcutHelp />

      {/* Back-to-top — minimal, only appears after scrolling. No bronze FAB. */}
      {showBackTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/80 text-foreground backdrop-blur-md transition-colors hover:bg-muted lg:bottom-6 lg:right-6"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      )}
    </>
  );
}
