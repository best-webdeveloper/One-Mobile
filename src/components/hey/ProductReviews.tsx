"use client";

import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, Loader2, Check, MessageSquarePlus } from "lucide-react";
import type { Product } from "@/lib/types";
import { useReviewStore } from "@/lib/review-store";

function StarRow({
  rating,
  setRating,
  size = "h-4 w-4",
}: {
  rating: number;
  setRating?: (n: number) => void;
  size?: string;
}) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={setRating ? () => setRating(n) : undefined}
          disabled={!setRating}
          className={`${setRating ? "cursor-pointer transition-transform hover:scale-110" : "cursor-default"} ${n <= rating ? "text-bronze" : "text-muted-foreground/30"}`}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
        >
          <Star className={`${size} ${n <= rating ? "fill-current" : ""}`} />
        </button>
      ))}
    </div>
  );
}

export function ProductReviews({ product }: { product: Product }) {
  const reviews = useReviewStore((s) => s.reviews);
  const addReview = useReviewStore((s) => s.addReview);
  // Compute from the stable reviews array
  const productReviews = reviews
    .filter((r) => r.productId === product.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const count = productReviews.length;
  const avg =
    count > 0
      ? Math.round(
          (productReviews.reduce((acc, r) => acc + r.rating, 0) / count) * 10
        ) / 10
      : 0;

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setStatus("loading");
    await new Promise((r) => setTimeout(r, 700));
    addReview({
      productId: product.id,
      name: name.trim() || "Anonymous",
      rating,
      comment: comment.trim(),
    });
    setStatus("sent");
    setName("");
    setComment("");
    setRating(5);
    setTimeout(() => {
      setShowForm(false);
      setStatus("idle");
    }, 1500);
  };

  return (
    <div className="border-t border-border pt-4">
      {/* header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.6rem] uppercase tracking-widest text-bronze">
            Customer Reviews
          </span>
          {count > 0 && (
            <span className="flex items-center gap-1 text-[0.65rem] text-muted-foreground">
              <Star className="h-3 w-3 fill-bronze text-bronze" />
              {avg} ({count})
            </span>
          )}
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="flex items-center gap-1.5 font-mono text-[0.6rem] uppercase tracking-widest text-bronze transition-colors hover:text-bronze-soft"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {showForm ? "Cancel" : "Write a review"}
        </button>
      </div>

      {/* review form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={onSubmit}
            className="mb-4 space-y-2.5 overflow-hidden rounded-2xl border border-border bg-card/40 p-3"
          >
            <div className="flex items-center gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (optional)"
                className="flex-1 rounded-lg border border-border bg-card/40 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-bronze/50 focus:outline-none"
              />
              <div className="flex flex-col items-end gap-1">
                <span className="font-mono text-[0.5rem] uppercase tracking-widest text-muted-foreground">
                  Rating
                </span>
                <StarRow rating={rating} setRating={setRating} />
              </div>
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this device…"
              rows={2}
              className="w-full resize-none rounded-lg border border-border bg-card/40 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-bronze/50 focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={status === "loading" || status === "sent"}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-bronze px-3 py-2 text-xs font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              {status === "loading" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : status === "sent" ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Posted
                </>
              ) : (
                "Post Review"
              )}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* reviews list */}
      {reviews.length === 0 ? (
        <p className="text-xs text-muted-foreground/70">
          No reviews yet. Be the first to share your experience.
        </p>
      ) : (
        <div className="max-h-40 space-y-2 overflow-y-auto scroll-luxe">
          {reviews.map((r) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-border bg-card/30 p-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-bronze/15 font-display text-[0.6rem] text-bronze">
                    {r.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-medium text-foreground">{r.name}</span>
                </div>
                <StarRow rating={r.rating} size="h-3 w-3" />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {r.comment}
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
