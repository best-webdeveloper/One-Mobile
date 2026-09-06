"use client";

import { create } from "zustand";
import type { Product } from "@/lib/types";

const MAX_RECENT = 8;

type RecentState = {
  items: Product[];
  add: (p: Product) => void;
  clear: () => void;
  /**
   * Patch a single product in the recently-viewed list (in place) so
   * saved edits (name, price, image, …) are reflected without a
   * re-fetch. Called by HomeClient.onProductSaved — single source of
   * truth.
   */
  updateProduct: (updated: Product) => void;
};

export const useRecentStore = create<RecentState>((set, get) => ({
  items: [],
  add: (p) => {
    const s = get();
    // dedupe + move to front, cap at MAX_RECENT
    const filtered = s.items.filter((i) => i.id !== p.id);
    set({ items: [p, ...filtered].slice(0, MAX_RECENT) });
  },
  clear: () => set({ items: [] }),
  updateProduct: (updated) =>
    set({
      items: get().items.map((i) =>
        i.id === updated.id ? { ...i, ...updated } : i,
      ),
    }),
}));

export { MAX_RECENT };
