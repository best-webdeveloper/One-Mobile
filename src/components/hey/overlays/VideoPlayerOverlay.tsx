"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import {
  X,
  ExternalLink,
  Play,
  Film,
  ArrowLeft,
  RotateCw,
} from "lucide-react";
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

/**
 * Tries to convert a public video URL into an embeddable iframe URL.
 * Returns null if the platform isn't supported for embedding.
 */
function toEmbedUrl(url: string, platform: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (platform === "tiktok" || host.includes("tiktok.com")) {
      // /@user/video/1234567890 → /embed/v2/1234567890
      const m = u.pathname.match(/\/video\/(\d+)/);
      if (m) return `https://www.tiktok.com/embed/v2/${m[1]}`;
      return null;
    }
    if (platform === "youtube" || host.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
      const m = u.pathname.match(/\/embed\/([\w-]+)/);
      if (m) return `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0`;
      const shorts = u.pathname.match(/\/shorts\/([\w-]+)/);
      if (shorts) return `https://www.youtube.com/embed/${shorts[1]}?autoplay=1&rel=0`;
      return null;
    }
    if (platform === "instagram" || host.includes("instagram.com")) {
      // /p/POSTID/ or /reel/POSTID/
      const m = u.pathname.match(/\/(p|reel)\/([^/]+)/);
      if (m) return `https://www.instagram.com/p/${m[2]}/embed`;
      return null;
    }
    if (platform === "facebook" || host.includes("facebook.com")) {
      // Facebook embeds require the plugins/video.php URL
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        url
      )}&show_text=false&autoplay=true`;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * VideoPlayerOverlay — full-screen in-app video viewer with a VERY visible
 * exit button. Used by VideosSection and VideoBrowseOverlay.
 *
 * Behavior:
 *  - Opens at z-[110] so it sits above ALL other overlays (ProductQuickView
 *    at z-100, browse overlays at z-105, nav at z-50).
 *  - If the platform supports iframe embedding, the video plays inline.
 *  - Otherwise, the external URL is opened in a new tab AND the overlay
 *    shows a clear "Open on {Platform}" button + a prominent EXIT button.
 *  - Escape key + backdrop click also close the overlay.
 *  - The EXIT button is a large pill at the top with both icon + label,
 *    so users on mobile can always find it after watching the video.
 *  - A second EXIT button is rendered at the bottom on mobile (when video
 *    is embedded) so users can exit even if the top bar scrolls off.
 */
export function VideoPlayerOverlay({
  video,
  onClose,
}: {
  video: Video | null;
  onClose: () => void;
}) {
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [openedExternal, setOpenedExternal] = useState(false);

  useEffect(() => {
    if (!video) {
      setEmbedUrl(null);
      setOpenedExternal(false);
      return;
    }
    const embed = toEmbedUrl(video.externalUrl, video.platform);
    setEmbedUrl(embed);
    setOpenedExternal(false);

    // If we can't embed, automatically open in a new tab once — but keep
    // the overlay visible so the user has a clear way back to the site.
    if (!embed) {
      window.open(video.externalUrl, "_blank", "noopener,noreferrer");
      setOpenedExternal(true);
    }
  }, [video]);

  // Lock body scroll while open
  useEffect(() => {
    if (!video) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [video]);

  // Escape closes
  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [video, onClose]);

  const meta = video ? platformMeta(video.platform) : null;

  const openExternal = () => {
    if (!video) return;
    window.open(video.externalUrl, "_blank", "noopener,noreferrer");
    setOpenedExternal(true);
  };

  // Portal to document.body so the overlay escapes any ancestor stacking
  // contexts (e.g. the `isolate` on VideosSection) and always sits above
  // the fixed top nav.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {video && meta && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex flex-col"
        >
          {/* Opaque backdrop — no transparency so home page never bleeds through */}
          <div
            className="absolute inset-0 bg-black"
            onClick={onClose}
          />

          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 240 }}
            className="relative z-10 flex h-full flex-col bg-black"
          >
            {/* ─── TOP BAR — sticky, very visible EXIT button ─── */}
            <div className="relative z-30 flex items-center justify-between gap-3 bg-black/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-md sm:px-6">
              {/* Left: back arrow + video info */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={onClose}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[oklch(0.85_0.13_76/0.4)] bg-white/5 text-white transition-all duration-300 hover:border-[oklch(0.9_0.1_80/0.7)] hover:bg-[oklch(0.84_0.14_76/0.16)] hover:text-[oklch(0.93_0.05_87)]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm text-white sm:text-base">
                    {video.title}
                  </h3>
                  <p className="font-mono text-[0.55rem] uppercase tracking-widest text-[oklch(0.93_0.05_87/0.7)]">
                    {meta.label} · {formatViews(video.views)} views
                  </p>
                </div>
              </div>

              {/* Right: BIG EXIT button — icon + label so it's impossible to miss */}
              <button
                onClick={onClose}
                className="btn-gold flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold hover:scale-[1.03] active:scale-95 sm:px-5 sm:py-3"
                aria-label="Exit video"
              >
                <X className="h-5 w-5" strokeWidth={2.5} />
                <span className="hidden sm:inline">EXIT</span>
                <span className="sm:hidden">Exit</span>
              </button>

              {/* Gold header rule */}
              <div aria-hidden className="divider-gold absolute inset-x-0 bottom-0" />
            </div>

            {/* ─── VIDEO STAGE ─── */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden">
              {embedUrl ? (
                // Embedded iframe (TikTok / YouTube / Instagram / Facebook)
                <div className="relative h-full w-full">
                  <iframe
                    src={embedUrl}
                    title={video.title}
                    className="absolute inset-0 h-full w-full"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                    scrolling="no"
                  />
                </div>
              ) : (
                // Fallback: large thumbnail + open-on-platform button.
                // Shown when the platform doesn't support embedding.
                <div className="relative flex h-full w-full flex-col items-center justify-center gap-6 p-6">
                  {video.thumbnail ? (
                    <div className="relative aspect-[9/16] h-auto max-h-[55vh] overflow-hidden rounded-2xl border border-[oklch(0.85_0.13_76/0.4)] shadow-[0_0_50px_-10px_oklch(0.78_0.15_70/0.45),0_25px_50px_-12px_oklch(0_0_0/0.8)]">
                      <img
                        src={imgUrl(video.thumbnail)}
                        alt={video.title}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div
                          className="relative flex h-16 w-16 items-center justify-center rounded-full border border-gold-bright/60 text-[oklch(0.15_0.02_55)]"
                          style={{
                            background:
                              "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
                            boxShadow:
                              "0 0 0 1px oklch(0.93 0.02 78 / 0.3), 0 1px 0 0 oklch(0.98 0.01 78 / 0.6) inset, 0 -1px 0 0 oklch(0.5 0.12 340 / 0.5) inset, 0 8px 26px -6px oklch(0.7 0.15 84 / 0.55)",
                          }}
                        >
                          <Play className="h-7 w-7 translate-x-0.5 fill-current" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center rounded-full border border-[oklch(0.85_0.13_76/0.35)] bg-[oklch(0.84_0.14_76/0.08)]">
                      <Film className="h-12 w-12 text-[oklch(0.84_0.14_76/0.6)]" />
                    </div>
                  )}

                  <div className="text-center">
                    <p className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-[oklch(0.93_0.05_87/0.6)]">
                      {openedExternal
                        ? "Opened in new tab"
                        : "This video plays on the platform"}
                    </p>
                    <p className="mt-2 max-w-md text-sm text-white/80">
                      Tap below to open it on {meta.label}, then come back
                      here and tap EXIT to return to the site.
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-3 sm:flex-row">
                    <button
                      onClick={openExternal}
                      className="btn-gold flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold hover:scale-[1.03] active:scale-95"
                    >
                      {openedExternal ? (
                        <RotateCw className="h-4 w-4" />
                      ) : (
                        <ExternalLink className="h-4 w-4" />
                      )}
                      <span>
                        {openedExternal
                          ? `Open ${meta.label} again`
                          : `Watch on ${meta.label}`}
                      </span>
                    </button>
                    <button
                      onClick={onClose}
                      className="flex items-center gap-2 rounded-full border border-[oklch(0.85_0.13_76/0.45)] bg-white/5 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:border-[oklch(0.9_0.1_80/0.7)] hover:bg-[oklch(0.84_0.14_76/0.16)] hover:text-[oklch(0.93_0.05_87)]"
                    >
                      <X className="h-4 w-4" />
                      Exit
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ─── BOTTOM SAFETY BAR — always-visible EXIT on mobile too ─── */}
            {embedUrl && (
              <div className="z-30 flex items-center justify-center border-t border-[oklch(0.85_0.13_76/0.3)] bg-black/95 px-4 py-3 backdrop-blur-md sm:hidden">
                <button
                  onClick={onClose}
                  className="btn-gold flex items-center gap-2 rounded-full px-8 py-3 text-sm font-bold active:scale-95"
                >
                  <X className="h-5 w-5" strokeWidth={2.5} />
                  EXIT VIDEO
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
