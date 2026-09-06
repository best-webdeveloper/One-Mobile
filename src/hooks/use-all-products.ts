"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";

/**
 * Lazily fetch the FULL product catalog (all 1000+ items).
 *
 * The bootstrap endpoint only sends a curated subset (~60 items) to keep
 * the initial page load small. Components that need the full list — the
 * browse overlay and the command palette — call this hook to fetch it
 * on demand. The result is memoized in a module-level cache so the second
 * caller gets it instantly.
 *
 * Pass `enabled: true` to trigger the fetch (e.g. when an overlay opens).
 * While `enabled` is false the hook returns `null` and does nothing.
 *
 * IMPORTANT — single source of truth:
 *   The module-level `cache` is the only place the full product list lives
 *   in the browser. After ANY product edit (PUT /api/admin/products),
 *   call `bustAllProductsCache()` so the next call re-fetches the fresh
 *   data from the server. Without this, the browse overlay and command
 *   palette would show stale data forever after the first edit.
 *
 *   `bustAllProductsCache()` is also called automatically whenever a
 *   product is updated through the InlineProductEditor (see
 *   HomeClient.onProductSaved).
 */

let cache: Product[] | null = null;
let inflight: Promise<Product[]> | null = null;

async function fetchAll(): Promise<Product[]> {
  if (cache) return cache;
  if (inflight) return inflight;
  inflight = fetch("/api/products?limit=2000", { cache: "no-store" })
    .then((r) => r.json())
    .then((d: { items: Product[] }) => {
      cache = d.items ?? [];
      inflight = null;
      return cache;
    })
    .catch(() => {
      inflight = null;
      return [];
    });
  return inflight;
}

/**
 * Bust the module-level cache. The NEXT call to `useAllProducts(true)` (or
 * `getAllProducts()`) will re-fetch from the server.
 *
 * Use this after any product mutation (PUT /api/admin/products, DELETE,
 * POST) so the browse overlay and command palette don't show stale data.
 */
export function bustAllProductsCache(): void {
  cache = null;
  inflight = null;
}

/**
 * Patch a single product in the module-level cache (in place) so already-
 * mounted components that read from `cache` see the new fields instantly
 * without waiting for a re-fetch.
 *
 * Call this RIGHT AFTER a successful PUT /api/admin/products so the
 * browse overlay / command palette reflect the edit even before
 * `bustAllProductsCache` + re-fetch round-trips.
 */
export function patchProductInCache(updated: Product): void {
  if (!cache) return;
  const idx = cache.findIndex((p) => p.id === updated.id);
  if (idx >= 0) {
    cache[idx] = { ...cache[idx], ...updated };
  } else {
    // Product not in cache yet — prepend it so it appears at the top.
    cache = [updated, ...cache];
  }
}

/**
 * Synchronous accessor for the current cache contents (or null if the
 * full list hasn't been fetched yet). Useful for components that want
 * to read the cached data without triggering a fetch.
 */
export function getAllProducts(): Product[] | null {
  return cache;
}

export function useAllProducts(enabled: boolean) {
  // Lazy initializer reads the module-level cache so a component mounting
  // after the fetch has already completed gets the data immediately,
  // without needing a setState-in-effect.
  const [products, setProducts] = useState<Product[] | null>(() =>
    enabled ? cache : null,
  );

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    // fetchAll() returns the cache instantly if it's populated; the
    // .then() callback defers the setState to a microtask, which avoids
    // the "synchronous setState in effect" anti-pattern.
    fetchAll().then((list) => {
      if (mounted && list !== products) setProducts(list);
    });
    return () => {
      mounted = false;
    };
  }, [enabled]);

  return products;
}
