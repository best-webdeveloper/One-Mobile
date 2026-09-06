"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { X, Play, Film, ArrowLeft } from "lucide-react";
import type { Video } from "@/lib/types";
import { imgUrl } from "@/lib/img";

// ─── Helpers (mirror of VideosSection) ─────────────────────────────
const formatViews = (n: number) =>
  n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "K" : String(n);

const platformMeta = (p: string) => {
  // Refined gold-family tints — every platform badge reads as warm metal.
  const map: Record<string, { label: string; raw: string }> = {
    tiktok: { label: "TikTok", raw: "0.84 0.14 76" },
    instagram: { label: "Instagram", raw: "0.93 0.05 87" },
    facebook: { label: "Facebook", raw: "0.74 0.16 60" },
    youtube: { label: "YouTube", raw: "0.63 0.15 44" },
  };
  const v = map[p] ?? { label: p, raw: "0.84 0.14 76" };
  return {
    label: v.label,
    color: `oklch(${v.raw})`,
    border: `oklch(${v.raw} / 0.45)`,
    bg: `oklch(${v.raw} / 0.16)`,
  };
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "tiktok", label: "TikTok" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
] as const;

// ─── Overlay ───────────────────────────────────────────────────────
export function VideoBrowseOverlay({
  open,
  onClose,
  videos,
  onPlay,
}: {
  open: boolean;
  onClose: () => void;
  videos: Video[];
  onPlay: (v: Video) => void;
}) {
  const [filter, setFilter] = useState<string>("all");

  // Lock body scroll while the overlay is open.
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Escape closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => (filter === "all" ? videos : videos.filter((v) => v.platform === filter)),
    [videos, filter]
  );

  // Portal to document.body so the overlay escapes any ancestor stacking
  // contexts (e.g. the `isolate` on VideosSection) and always sits above
  // the fixed top nav.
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
          {/* Ambient gold radiance + grain behind the library */}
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
              completely hidden behind this full-screen sub-page. The EXIT
              button is at the top-right, fully visible, never covered. */}
          <div className="sticky top-0 z-20 bg-background/95 px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-md sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={onClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--gold-hairline)] text-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_8px_24px_-8px_oklch(0.78_0.15_70/0.5)]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Film className="h-5 w-5 shrink-0 text-gold-bright" />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base text-foreground sm:text-lg">
                    Video Library
                  </h3>
                  <p className="font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground sm:text-[0.6rem]">
                    <span className="text-gold-bright">{filtered.length}</span> of {videos.length} clips
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="btn-gold flex h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold hover:scale-[1.03] active:scale-95"
                aria-label="Close library"
              >
                <X className="h-5 w-5" strokeWidth={2.5} />
                <span>EXIT</span>
              </button>
            </div>

            {/* Platform filter pills — inline below the header */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-300 ${
                    filter === f.key
                      ? "border border-gold/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                      : "border border-[var(--gold-hairline)] text-muted-foreground hover:border-gold/50 hover:text-gold-bright"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Gold header rule */}
            <div aria-hidden className="divider-gold absolute inset-x-0 bottom-0" />
          </div>

          {/* Grid — scrollable area below the sticky header */}
          <div className="flex-1 overflow-y-auto scroll-luxe px-5 py-6 sm:px-8">
            {filtered.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/35 bg-gold/10 shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.45)]">
                  <Film className="h-7 w-7 text-gold-bright" />
                </div>
                <p className="text-foreground">No videos on this platform yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {filtered.map((v) => {
                  const meta = platformMeta(v.platform);
                  return (
                    <motion.button
                      key={v.id}
                      onClick={() => onPlay(v)}
                      whileHover={{ y: -4 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="card-luxe border-gold-hairline group relative block aspect-[9/16] overflow-hidden rounded-2xl border border-transparent text-left"
                    >
                      {v.thumbnail ? (
                        <img
                          src={imgUrl(v.thumbnail)}
                          alt={v.title}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
                          No thumbnail
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/30" />

                      {/* Gold border glow on hover */}
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-gold/0 transition-shadow duration-500 group-hover:ring-gold/60 group-hover:shadow-[0_0_38px_-4px_oklch(0.78_0.15_70/0.4)]"
                      />

                      {/* Platform chip */}
                      <div className="absolute left-2.5 top-2.5">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] backdrop-blur-md"
                          style={{
                            borderColor: meta.border,
                            color: meta.color,
                            background: meta.bg,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: meta.color }}
                          />
                          {meta.label}
                        </span>
                      </div>

                      {/* Duration */}
                      {v.duration && (
                        <div className="absolute bottom-2.5 right-2.5">
                          <span className="rounded-full border border-gold/35 bg-black/55 px-1.5 py-0.5 font-mono text-[0.55rem] tracking-[0.12em] text-champagne backdrop-blur-md">
                            {v.duration}
                          </span>
                        </div>
                      )}

                      {/* Play overlay — engraved gold disc with breathing halo */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div
                          className="relative flex h-12 w-12 items-center justify-center rounded-full border border-gold-bright/60 text-[oklch(0.15_0.02_55)] transition-transform duration-300 group-hover:scale-110"
                          style={{
                            background:
                              "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
                            boxShadow:
                              "0 0 0 1px oklch(0.93 0.02 78 / 0.3), 0 1px 0 0 oklch(0.98 0.01 78 / 0.6) inset, 0 -1px 0 0 oklch(0.5 0.12 340 / 0.5) inset, 0 8px 26px -6px oklch(0.7 0.15 84 / 0.55)",
                          }}
                        >
                          <span
                            aria-hidden
                            className="animate-glow-breathe motion-reduce:animate-none absolute -inset-1.5 rounded-full border border-gold/50 shadow-[0_0_22px_3px_oklch(0.78_0.15_70/0.35)]"
                          />
                          <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                        </div>
                      </div>

                      {/* Title + views */}
                      <div className="absolute bottom-2.5 left-2.5 right-10">
                        <h4 className="line-clamp-2 font-display text-xs leading-tight text-white drop-shadow sm:text-sm">
                          {v.title}
                        </h4>
                        <p className="mt-1 inline-flex items-center rounded-full border border-gold/25 bg-black/40 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-widest text-champagne/90 backdrop-blur-md">
                          {formatViews(v.views)} views
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
