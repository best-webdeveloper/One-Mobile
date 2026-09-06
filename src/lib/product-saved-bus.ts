"use client";

// Centralized "product saved" event bus. See file docstring below.

import type { Product } from "@/lib/types";
import {
  bustAllProductsCache,
  patchProductInCache,
} from "@/hooks/use-all-products";
import { useWishlistStore } from "@/lib/wishlist-store";
import { useCompareStore } from "@/lib/compare-store";
import { useRecentStore } from "@/lib/recent-store";

/**
 * Centralized "product saved" event bus.
 *
 * Why this exists:
 *   ProductQuickView is mounted in MANY places (MobileAppShell,
 *   CategoryExplorer, YouMightLike, ProductsSection, RecentlyViewed,
 *   GlobalUI, and HomeClient's heroActive path). Each instance can save
 *   a product via the InlineProductEditor. After the save, EVERY
 *   in-browser copy of the product needs to be patched.
 *
 *   Rather than threading an `onRefresh` callback through 6+ parent
 *   components (error-prone and easy to forget), ProductQuickView just
 *   calls `notifyProductSaved(updated)` and the listeners handle the
 *   rest:
 *
 *     - patchProductInCache / bustAllProductsCache — refreshes the
 *       useAllProducts module-level cache (browse overlay, command
 *       palette).
 *     - wishlist / compare / recent store updateProduct() — patches
 *       the product in those Zustand stores in place.
 *     - The "hey-product-saved" window event — HomeClient listens for
 *       this and uses it as the signal to refetch /api/bootstrap (so
 *       every home section re-renders with the new data) AND to
 *       refetch /api/hero-products (so Hero flanking cards refresh).
 *
 *   This gives us a SINGLE SOURCE OF TRUTH: the DB row is updated by
 *   the PUT, then every browser-side copy is patched in place, then a
 *   background re-fetch picks up anything we missed. Edit once → see
 *   it everywhere.
 */

const EVENT_NAME = "hey-product-saved";

/**
 * Notify the rest of the app that a product was just saved (PUT
 * /api/admin/products). Patches every in-browser copy of the product
 * and emits a window event so HomeClient can refetch the bootstrap +
 * hero-products endpoints.
 *
 * Safe to call from any client component. No-ops on the server.
 */
export function notifyProductSaved(updated: Product): void {
  if (typeof window === "undefined") return;

  // 1. Patch + bust the useAllProducts module-level cache.
  patchProductInCache(updated);
  bustAllProductsCache();

  // 2. Patch the wishlist / compare / recently-viewed Zustand stores.
  //    Each store's updateProduct() patches the product in place so
  //    any mounted component reading from that store re-renders with
  //    the new fields.
  useWishlistStore.getState().updateProduct(updated);
  useCompareStore.getState().updateProduct(updated);
  useRecentStore.getState().updateProduct(updated);

  // 3. Emit a window event so HomeClient (which owns the bootstrap
  //    fetch) can refetch and propagate the update to every home
  //    section that reads from `data.products`.
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: updated }));
}

/**
 * Subscribe to "product saved" events. Returns an unsubscribe function.
 *
 * Used by HomeClient to refetch /api/bootstrap (and /api/hero-products)
 * after every save so every home section reflects the edit. The
 * `handler` is called with the updated product.
 */
export function subscribeToProductSaved(
  handler: (updated: Product) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const listener = (e: Event) => {
    const ce = e as CustomEvent<Product>;
    if (ce.detail) handler(ce.detail);
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
