"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Review = {
  id: string;
  productId: string;
  name: string;
  rating: number; // 1-5
  comment: string;
  createdAt: string;
};

type ReviewState = {
  reviews: Review[];
  addReview: (r: Omit<Review, "id" | "createdAt">) => void;
  getProductReviews: (productId: string) => Review[];
  getAverageRating: (productId: string) => { avg: number; count: number };
};

export const useReviewStore = create<ReviewState>()(
  persist(
    (set, get) => ({
      reviews: [],
      addReview: (r) =>
        set({
          reviews: [
            {
              ...r,
              id: `rv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
              createdAt: new Date().toISOString(),
            },
            ...get().reviews,
          ],
        }),
      getProductReviews: (productId) =>
        get().reviews
          .filter((r) => r.productId === productId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getAverageRating: (productId) => {
        const productReviews = get().reviews.filter((r) => r.productId === productId);
        if (productReviews.length === 0) return { avg: 0, count: 0 };
        const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
        return {
          avg: Math.round((sum / productReviews.length) * 10) / 10,
          count: productReviews.length,
        };
      },
    }),
    {
      name: "hey-reviews",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
