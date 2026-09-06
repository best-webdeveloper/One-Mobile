"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product } from "@/lib/types";

type WishlistState = {
  items: Product[];
  add: (p: Product) => void;
  remove: (id: string) => void;
  toggle: (p: Product) => void;
  clear: () => void;
  has: (id: string) => boolean;
  /**
   * Patch a single product in the wishlist (in place) so the saved
   * edits (name, price, image, …) are reflected without a re-fetch.
   * Called by HomeClient.onProductSaved — single source of truth.
   */
  updateProduct: (updated: Product) => void;
  isOpen: boolean;
  setOpen: (v: boolean) => void;
};

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (p) => {
        if (get().items.some((i) => i.id === p.id)) return;
        set({ items: [...get().items, p] });
      },
      remove: (id) =>
        set({ items: get().items.filter((i) => i.id !== id) }),
      toggle: (p) => {
        const s = get();
        if (s.items.some((i) => i.id === p.id)) {
          set({ items: s.items.filter((i) => i.id !== p.id) });
        } else {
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
      name: "hey-wishlist",
      storage: createJSONStorage(() => localStorage),
      // Only persist the items array — not the isOpen state
      partialize: (state) => ({ items: state.items }),
    }
  )
);
