"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  type MotionValue,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, ArrowLeft, Play, RotateCcw, Film } from "lucide-react";
import type { Video } from "@/lib/types";
import { imgUrl } from "@/lib/img";
import { SectionTitle, Reveal } from "@/components/hey/primitives";
import { VideoBrowseOverlay } from "@/components/hey/overlays/VideoBrowseOverlay";
import { VideoPlayerOverlay } from "@/components/hey/overlays/VideoPlayerOverlay";

// ─── Helpers ───────────────────────────────────────────────────────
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
    border: `oklch(${v.raw} / 0.58)`,
    bg: `oklch(${v.raw} / 0.19)`,
  };
};

// ─── Stack geometry per relative position ─────────────────────────
// relPos = absoluteIndex - currentTopIndex
// 0  → current top card (centered, full visibility)
// +1 → next card (peeking on the RIGHT, tilted right, dim)
// -1 → previous card (peeking on the LEFT, tilted left, dim)
// ±2 → further peek (more dim, more tilt)
type StackCfg = {
  scale: number;
  rot: number;
  opacity: number;
  blur: number;
  xFrac: number; // fraction of card width, translated horizontally
  z: number;
};

function getStackCfg(relPos: number): StackCfg | null {
  if (relPos === 0) {
    return { scale: 1.0, rot: 0, opacity: 1.0, blur: 0, xFrac: 0, z: 30 };
  }
  const abs = Math.abs(relPos);
  if (abs === 1) {
    return {
      scale: 0.86,
      rot: relPos * 9,
      opacity: 0.5,
      blur: 3,
      xFrac: relPos * 0.6,
      z: 20,
    };
  }
  if (abs === 2) {
    return {
      scale: 0.72,
      rot: relPos * 13,
      opacity: 0.22,
      blur: 6,
      xFrac: relPos * 1.0,
      z: 10,
    };
  }
  return null;
}

// ─── Section ───────────────────────────────────────────────────────
export function VideosSection({ videos }: { videos: Video[] }) {
  const [i, setI] = useState(0); // index of the current top (centered) card
  const [browseOpen, setBrowseOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const dragX = useMotionValue(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(360);
  const animating = useRef(false);

  // Measure the stage width (used to translate peek cards by a fraction of
  // their own width).
  useEffect(() => {
    if (!stageRef.current) return;
    const update = () => {
      if (stageRef.current) setStageW(stageRef.current.offsetWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, []);

  const goNext = useCallback(() => {
    setI((c) => (c + 1) % videos.length);
    animate(dragX, 0, { type: "spring", stiffness: 220, damping: 30 });
  }, [dragX, videos.length]);

  const goPrev = useCallback(() => {
    setI((c) => (c - 1 + videos.length) % videos.length);
    animate(dragX, 0, { type: "spring", stiffness: 220, damping: 30 });
  }, [dragX, videos.length]);

  const reset = useCallback(() => {
    setI(0);
    dragX.set(0);
  }, [dragX]);

  const onDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      const threshold = Math.min(110, stageW * 0.25);
      if (
        info.offset.x < -threshold ||
        info.velocity.x < -500
      ) {
        goNext();
      } else if (
        info.offset.x > threshold ||
        info.velocity.x > 500
      ) {
        goPrev();
      } else {
        animate(dragX, 0, { type: "spring", stiffness: 400, damping: 32 });
      }
    },
    [goNext, goPrev, stageW, dragX]
  );

  // Keyboard accessibility: ← previous · → next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (browseOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, browseOpen]);

  const empty = videos.length === 0;
  const atStart = false; // Always wrap — never at start
  const atEnd = false; // Always wrap — never at end
  const allSeen = false;

  // Visible window: a span of 5 cards around the current index (i ± 2),
  // with WRAP-AROUND so the last videos appear on the left when at the
  // beginning, and the first videos appear on the right when at the end.
  const visible: { video: Video; absIdx: number }[] = [];
  if (!empty) {
    for (let offset = -2; offset <= 2; offset++) {
      const absIdx = ((i + offset) % videos.length + videos.length) % videos.length;
      visible.push({ video: videos[absIdx], absIdx });
    }
  }

  return (
    // `isolate` creates a stacking context so the deck's high z-indexes
    // cannot escape above the fixed nav (z-50) or the browse overlay (z-80).
    <section
      id="videos" data-tone="videos"
      className="relative isolate overflow-hidden py-16 sm:py-24"
    >
      {/* Ambient gold radiance + grain */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.07] blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-jewel-plum/[0.08] blur-[120px]" />
        <div className="absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 aura-gold" />
      </div>
      <div className="grain pointer-events-none absolute inset-0" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionTitle
            index="04 — Watch"
            eyebrow="In Our Store"
            title={
              <>
                Meet us in{" "}
                <span className="text-gold-gradient italic">person.</span>
              </>
            }
            subtitle="5.2M views on a single Reel — viral moments from the store that built a 255K-strong TikTok audience. Swipe through the highlights."
          />
        </Reveal>

        {/* ─── Deck stage ─── */}
        <div className="mt-14 flex flex-col items-center">
          <div
            ref={stageRef}
            className="relative"
            style={{
              height: "min(70vh, 720px)",
              aspectRatio: "9 / 16",
              maxWidth: "86vw",
            }}
          >
            {empty ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card-luxe border-gold-hairline absolute inset-0 flex flex-col items-center justify-center gap-5 rounded-3xl px-6 text-center"
                style={{ position: "absolute" }}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/40 bg-gold/10 shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.4),0_0_18px_-4px_oklch(0.62_0.11_340/0.4)]">
                  <Film className="h-7 w-7 text-gold-bright" />
                </div>
                <div>
                  <p className="font-display text-2xl text-foreground">
                    No videos yet.
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Check back soon — moments drop weekly.
                  </p>
                </div>
              </motion.div>
            ) : (
              <>
                {visible.map(({ video: v, absIdx }) => {
                  // Compute relative position with wrap-around logic.
                  // If the absolute index is near the wrap boundary (e.g.
                  // absIdx = 22 when i = 0), we compute the shortest
                  // circular distance.
                  let relPos = absIdx - i;
                  // Adjust for wrap-around: if |relPos| > half the list,
                  // wrap it the other way so the card appears on the
                  // correct side.
                  if (relPos > videos.length / 2) relPos -= videos.length;
                  if (relPos < -videos.length / 2) relPos += videos.length;
                  const cfg = getStackCfg(relPos);
                  if (!cfg) return null;
                  return (
                    <StackedCard
                      key={`${v.id}-${absIdx}`}
                      video={v}
                      relPos={relPos}
                      stageW={stageW}
                      dragX={dragX}
                      onDragEnd={onDragEnd}
                      onOpen={() => setActiveVideo(v)}
                    />
                  );
                })}
              </>
            )}
          </div>

          {/* Counter + arrow controls */}
          <div className="mt-10 flex items-center gap-5">
            <DeckArrow
              dir="left"
              onClick={goPrev}
              disabled={atStart || empty}
            />
            <div className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground tabular-nums">
              <span className="text-gold-bright">
                {Math.min(i + 1, videos.length).toString().padStart(2, "0")}
              </span>
              <span className="mx-1.5 text-muted-foreground/40">/</span>
              {videos.length.toString().padStart(2, "0")}
            </div>
            <DeckArrow
              dir="right"
              onClick={goNext}
              disabled={atEnd || empty}
            />
          </div>
          <p className="mt-4 font-mono text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground/60">
            Swipe · Tap to play · Arrow keys
          </p>

          {/* End-of-reel / View-all cluster */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {allSeen && (
              <motion.button
                onClick={reset}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <RotateCcw className="h-4 w-4" />
                Back to start
              </motion.button>
            )}
            <motion.button
              onClick={() => setBrowseOpen(true)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              className="btn-gold group relative overflow-hidden rounded-full px-8 py-4 text-sm font-semibold"
            >
              <span className="relative z-10 flex items-center gap-2">
                <Play className="h-4 w-4 fill-current" />
                View All Videos
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
              <span className="absolute inset-0 animate-shimmer" />
            </motion.button>
          </div>
        </div>
      </div>

      <VideoBrowseOverlay
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        videos={videos}
        onPlay={(v) => {
          setBrowseOpen(false);
          setActiveVideo(v);
        }}
      />

      <VideoPlayerOverlay video={activeVideo} onClose={() => setActiveVideo(null)} />
    </section>
  );
}

// ─── Stacked card ──────────────────────────────────────────────────
// Each card renders at a position relative to the current top index.
// When the index changes, the card's base motion values spring to the
// new position's config — producing a smooth horizontal carousel where
// the next card peeks on the right, the previous card on the left.
function StackedCard({
  video,
  relPos,
  stageW,
  dragX,
  onDragEnd,
  onOpen,
}: {
  video: Video;
  relPos: number;
  stageW: number;
  dragX: MotionValue<number>;
  onDragEnd: (_: unknown, info: PanInfo) => void;
  onOpen: () => void;
}) {
  const cfg = getStackCfg(relPos)!;
  const isTop = relPos === 0;

  // Base motion values (spring-animated when relPos changes)
  const baseScale = useMotionValue(cfg.scale);
  const baseRot = useMotionValue(cfg.rot);
  const baseOpacity = useMotionValue(cfg.opacity);
  const baseBlur = useMotionValue(cfg.blur);
  const baseX = useMotionValue(cfg.xFrac * stageW);

  useEffect(() => {
    const next = getStackCfg(relPos);
    if (!next) return;
    const opts = { type: "spring" as const, stiffness: 220, damping: 30 };
    animate(baseScale, next.scale, opts);
    animate(baseRot, next.rot, opts);
    animate(baseOpacity, next.opacity, opts);
    animate(baseBlur, next.blur, opts);
    animate(baseX, next.xFrac * stageW, opts);
  }, [relPos, stageW, baseScale, baseRot, baseOpacity, baseBlur, baseX]);

  // Drag-derived transforms (meaningful for the top card; for others the
  // drag offset is layered in too so the whole deck drifts with the swipe
  // — like a real carousel).
  const halfW = Math.max(stageW * 0.5, 1);
  const dragRot = useTransform(
    dragX,
    [-halfW, 0, halfW],
    [-12, 0, 12]
  );
  const dragBlur = useTransform(
    dragX,
    [-halfW, 0, halfW],
    [3, 0, 3]
  );
  const dragOpacity = useTransform(
    dragX,
    [-halfW * 0.8, 0, halfW * 0.8],
    [0.7, 1, 0.7]
  );

  // All cards translate by dragX so the whole deck drifts together —
  // this is what makes the swipe feel like a real carousel.
  const finalX = useTransform(
    [baseX, dragX],
    (vals) => {
      const [b, d] = vals as [number, number];
      return b + d;
    }
  );
  const finalRot = useTransform(
    [baseRot, dragRot],
    (vals) => {
      const [b, d] = vals as [number, number];
      return isTop ? b + d : b + d * 0.35;
    }
  );
  const finalOpacity = useTransform(
    [baseOpacity, dragOpacity],
    (vals) => {
      const [b, d] = vals as [number, number];
      return isTop ? b * d : b;
    }
  );
  const finalBlur = useTransform(
    [baseBlur, dragBlur],
    (vals) => {
      const [b, d] = vals as [number, number];
      return `blur(${b + (isTop ? d : d * 0.4)}px)`;
    }
  );

  // Tap-to-open (only when the drag was tiny).
  const pointerDown = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  return (
    <motion.div
      className="absolute inset-0 select-none"
      style={{
        zIndex: cfg.z,
        x: finalX,
        rotateZ: finalRot,
        scale: baseScale,
        opacity: finalOpacity,
        filter: finalBlur,
        touchAction: "pan-y",
      }}
      drag={isTop ? "x" : false}
      dragConstraints={false}
      dragElastic={0.7}
      dragMomentum={false}
      onDragStart={() => {
        dragged.current = true;
      }}
      onDragEnd={onDragEnd}
      onPointerDown={(e) => {
        if (!isTop) return;
        pointerDown.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        if (!isTop || !pointerDown.current) return;
        const dx = e.clientX - pointerDown.current.x;
        const dy = e.clientY - pointerDown.current.y;
        if (Math.hypot(dx, dy) < 8 && !dragged.current) {
          onOpen();
        }
        pointerDown.current = null;
      }}
    >
      <VideoCardFace video={video} interactive={isTop} />
    </motion.div>
  );
}

// ─── Card visual ───────────────────────────────────────────────────
function VideoCardFace({
  video,
  interactive,
}: {
  video: Video;
  interactive: boolean;
}) {
  const meta = platformMeta(video.platform);
  return (
    <div className="card-luxe border-gold-hairline group relative h-full w-full overflow-hidden rounded-3xl border border-transparent">
      {video.thumbnail ? (
        <img
          src={imgUrl(video.thumbnail)}
          alt={video.title}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
          No thumbnail
        </div>
      )}

      {/* Gradient overlays for legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/40" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/25 to-transparent" />
      {/* Gold border glow on hover */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-gold/0 shadow-none transition-shadow duration-700 group-hover:ring-gold/70 group-hover:shadow-[0_0_46px_-6px_oklch(0.78_0.15_70/0.55),0_0_22px_-8px_oklch(0.62_0.11_340/0.35)]"
      />

      {/* Platform chip (top-left) */}
      <div className="absolute left-4 top-4">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.2em] backdrop-blur-md shadow-[inset_0_1px_0_0_oklch(1_0_0/0.1)] transition-shadow duration-500 group-hover:shadow-[inset_0_1px_0_0_oklch(1_0_0/0.16),0_0_16px_-3px_currentColor]"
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

      {/* Duration (bottom-right) */}
      {video.duration && (
        <div className="absolute bottom-4 right-4">
          <span className="rounded-full border border-gold/45 bg-black/55 px-2.5 py-1 font-mono text-[0.6rem] tracking-[0.12em] text-champagne backdrop-blur-md">
            {video.duration}
          </span>
        </div>
      )}

      {/* Center play icon — engraved gold disc with a breathing halo ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          whileHover={interactive ? { scale: 1.12 } : undefined}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="relative flex h-16 w-16 items-center justify-center rounded-full border border-gold-bright/60 text-[oklch(0.15_0.02_55)]"
          style={{
            background:
              "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
            boxShadow:
              "0 0 0 1px oklch(0.93 0.02 78 / 0.3), 0 1px 0 0 oklch(0.98 0.01 78 / 0.6) inset, 0 -1px 0 0 oklch(0.5 0.12 340 / 0.5) inset, 0 8px 26px -6px oklch(0.7 0.15 84 / 0.55), 0 0 24px -6px oklch(0.62 0.11 340 / 0.45)",
          }}
        >
          {interactive && (
            <span
              aria-hidden
              className="animate-glow-breathe motion-reduce:animate-none absolute -inset-2 rounded-full border border-gold/50 shadow-[0_0_26px_3px_oklch(0.78_0.15_70/0.22),0_0_20px_-2px_oklch(0.62_0.11_340/0.34)]"
            />
          )}
          <Play className="h-6 w-6 translate-x-0.5 fill-current" />
        </motion.div>
      </div>

      {/* Title + views (bottom-left) */}
      <div className="absolute bottom-4 left-4 right-16">
        <h3 className="font-display text-base leading-snug text-white drop-shadow-lg sm:text-lg">
          {video.title}
        </h3>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-black/40 px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.22em] text-champagne/90 backdrop-blur-md">
          {formatViews(video.views)} views
        </p>
      </div>
    </div>
  );
}

// ─── Deck arrow control ────────────────────────────────────────────
function DeckArrow({
  dir,
  onClick,
  disabled,
}: {
  dir: "left" | "right";
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.08 } : undefined}
      whileTap={!disabled ? { scale: 0.92 } : undefined}
      aria-label={dir === "left" ? "Previous video" : "Next video"}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 bg-card/70 text-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_8px_24px_-8px_oklch(0.78_0.15_70/0.5)] disabled:cursor-not-allowed disabled:opacity-30"
    >
      {dir === "left" ? (
        <ArrowLeft className="h-5 w-5" />
      ) : (
        <ArrowRight className="h-5 w-5" />
      )}
    </motion.button>
  );
}
