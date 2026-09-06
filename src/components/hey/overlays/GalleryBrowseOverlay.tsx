"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { X, Images, ExternalLink, ArrowLeft } from "lucide-react";
import type { GalleryImage } from "@/lib/types";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "product", label: "Product" },
  { key: "store", label: "Store" },
  { key: "event", label: "Event" },
  { key: "lifestyle", label: "Lifestyle" },
];

/**
 * Full-screen image library overlay. Masonry grid of every gallery image,
 * category filter pills, and a click-to-open lightbox modal.
 */
export function GalleryBrowseOverlay({
  open,
  onClose,
  images,
}: {
  open: boolean;
  onClose: () => void;
  images: GalleryImage[];
}) {
  const [category, setCategory] = useState<string>("all");
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null);

  // Body scroll lock while overlay (or lightbox) is open.
  useEffect(() => {
    if (open || lightbox) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, lightbox]);

  const handleClose = () => {
    setCategory("all");
    setLightbox(null);
    onClose();
  };

  const filtered = useMemo(() => {
    if (category === "all") return images;
    return images.filter(
      (i) => (i.category ?? "").toLowerCase() === category
    );
  }, [images, category]);

  // Portal to document.body so the overlay escapes any ancestor stacking
  // contexts and always sits above the fixed top nav.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[105] flex flex-col bg-background"
        >
          {/* Ambient gold radiance + grain behind the gallery */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 grain"
          >
            <div className="absolute left-1/2 top-0 h-80 w-[42rem] max-w-full -translate-x-1/2 bg-gold/[0.07] blur-[130px]" />
            <div className="absolute bottom-0 right-1/4 h-72 w-72 bg-gold/[0.05] blur-[120px]" />
          </div>
          {/* FULL-SCREEN sub-page header — at the very top of the viewport
              (with safe-area padding for mobile notches). The overlay sits
              at z-[105] which is ABOVE the top nav (z-50), so the nav is
              completely hidden behind this full-screen sub-page. */}
          <div className="sticky top-0 z-20 bg-background/95 px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-md sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={handleClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--gold-hairline)] text-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_8px_24px_-8px_oklch(0.78_0.15_70/0.5)]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Images className="h-5 w-5 shrink-0 text-gold-bright" />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base text-foreground sm:text-lg">
                    Image Library
                  </h3>
                  <p className="font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground sm:text-[0.6rem]">
                    <span className="text-gold-bright">{filtered.length}</span> of {images.length} images
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="btn-gold flex h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold hover:scale-[1.03] active:scale-95"
                aria-label="Close library"
              >
                <X className="h-5 w-5" strokeWidth={2.5} />
                <span>EXIT</span>
              </button>
            </div>

            {/* Category pills — inline below the header */}
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCategory(c.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-300 ${
                    category === c.key
                      ? "border border-gold/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                      : "border border-[var(--gold-hairline)] text-muted-foreground hover:border-gold/50 hover:text-gold-bright"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Gold header rule */}
            <div aria-hidden className="divider-gold absolute inset-x-0 bottom-0" />
          </div>

          {/* Masonry grid — scrollable area below the sticky header */}
          <div className="flex-1 overflow-y-auto scroll-luxe px-5 py-6 sm:px-8">
            {filtered.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/35 bg-gold/10 shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.45)]">
                  <Images className="h-7 w-7 text-gold-bright" />
                </div>
                <p className="text-foreground">No images in this category.</p>
              </div>
            ) : (
              <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
                {filtered.map((img) => (
                  <motion.button
                    key={img.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    onClick={() => setLightbox(img)}
                    className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-xl border border-gold/30 bg-card text-left shadow-luxe transition-[border-color,box-shadow] duration-500 hover:border-gold/60 hover:shadow-[0_18px_40px_-16px_oklch(0_0_0/0.65),0_0_28px_-6px_oklch(0.78_0.15_70/0.45)] sm:mb-4"
                  >
                    <img
                      src={img.url}
                      alt={img.title ?? ""}
                      loading="lazy"
                      draggable={false}
                      className="w-full select-none object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-90" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      {img.category && (
                        <span className="rounded-full border border-gold/30 bg-black/45 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-widest text-champagne/90 backdrop-blur-md">
                          {img.category}
                        </span>
                      )}
                      {img.title && (
                        <p className="mt-1.5 text-sm font-medium text-champagne">
                          {img.title}
                        </p>
                      )}
                    </div>
                    <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-gold/40 bg-black/55 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                      <ExternalLink className="h-3.5 w-3.5 text-champagne" />
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Lightbox — sits ABOVE the sub-page within the same overlay */}
          <AnimatePresence>
            {lightbox && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-[90] flex items-center justify-center p-4 sm:p-8"
                onClick={() => setLightbox(null)}
              >
                <div className="absolute inset-0 bg-black/85 backdrop-blur-md" />
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 16 }}
                  transition={{ type: "spring", damping: 26, stiffness: 240 }}
                  className="card-luxe border-gold-hairline relative z-10 max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-transparent"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setLightbox(null)}
                    className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-gold/35 bg-card/80 text-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/70 hover:text-gold-bright hover:shadow-[0_0_20px_-4px_oklch(0.78_0.15_70/0.55)]"
                    aria-label="Close image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <img
                    src={lightbox.url}
                    alt={lightbox.title ?? ""}
                    className="max-h-[70vh] w-full object-contain"
                  />
                  <div className="flex items-center justify-between gap-4 border-t border-[var(--gold-hairline)] px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-base font-medium text-foreground">
                        {lightbox.title ?? "Untitled"}
                      </p>
                      <p className="font-mono text-[0.55rem] uppercase tracking-widest text-gold">
                        {lightbox.category ?? "image"}
                      </p>
                    </div>
                    <a
                      href={lightbox.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-medium text-gold transition-all duration-300 hover:border-gold/70 hover:bg-gold/20 hover:text-gold-bright hover:shadow-[0_0_18px_-6px_oklch(0.78_0.15_70/0.5)]"
                    >
                      <ExternalLink className="h-3 w-3" /> Open Original
                    </a>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
