"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product } from "@/lib/types";

const MAX_COMPARE = 3;

type CompareState = {
  items: Product[];
  add: (p: Product) => void;
  remove: (id: string) => void;
  toggle: (p: Product) => void;
  clear: () => void;
  has: (id: string) => boolean;
  /**
   * Patch a single product in the compare list (in place) so the saved
   * edits (name, price, image, …) are reflected without a re-fetch.
   * Called by HomeClient.onProductSaved — single source of truth.
   */
  updateProduct: (updated: Product) => void;
  isOpen: boolean;
  setOpen: (v: boolean) => void;
};

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (p) => {
        const s = get();
        if (s.items.some((i) => i.id === p.id)) return;
        if (s.items.length >= MAX_COMPARE) return;
        set({ items: [...s.items, p] });
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      toggle: (p) => {
        const s = get();
        if (s.items.some((i) => i.id === p.id)) {
          set({ items: s.items.filter((i) => i.id !== p.id) });
        } else if (s.items.length < MAX_COMPARE) {
          set({ items: [...s.items, p] });
        }
      },
      clear: () => set({ items: [], isOpen: false }),
      has: (id) => get().items.some((i) => i.id === id),
      updateProduct: (updated) =>
        set({
          items: get().items.map((i) =>
            i.id === updated.id ? { ...i, ...updated } : i,
          ),
        }),
      isOpen: false,
      setOpen: (v) => set({ isOpen: v }),
    }),
    {
      name: "hey-compare",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export { MAX_COMPARE };
