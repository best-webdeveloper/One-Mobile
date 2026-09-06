"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Hand, X } from "lucide-react";
import type { GalleryImage } from "@/lib/types";
import { imgUrl } from "@/lib/img";
import { SectionTitle, Reveal } from "@/components/hey/primitives";
import { GalleryBrowseOverlay } from "@/components/hey/overlays/GalleryBrowseOverlay";

const DEG = Math.PI / 180;

type Tile = {
  key: string;
  image: GalleryImage;
  lat: number; // radians
  lon: number; // radians
  // unit-sphere local position (matches lat/lon convention below)
  x: number;
  y: number;
  z: number;
};

/**
 * Distribute images across a sphere using a Fibonacci lattice.
 * Each tile's local position is (cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon)),
 * which matches the CSS transform `rotateY(lon) rotateX(-lat) translateZ(R)`.
 *
 * DYNAMIC SIZING — the tile edge length is derived from a sphere-coverage
 * target so the globe always looks dense and intentional:
 *   • Each of the n tiles should occupy ≈ coverage · 4πR²/n of surface
 *     → tile ≈ R · √(4π · coverage / n)
 *   • Few images  → ratio clamps UP   (bigger, bolder tiles)
 *   • Many images → ratio clamps DOWN (compact, mosaic-like tiles)
 * The ratio feeds `--tile: calc(var(--globe-r) * ratio)`, so tiles scale
 * with the responsive globe radius automatically. When the admin adds or
 * removes images via the panel, both placement AND size recompute from
 * the live count on the next render — no manual tuning needed.
 *
 * MIN_DENSITY — with very few photos the raw sphere would feel empty from
 * most angles, so photos are placed more than once (same images, simply
 * redistributed around the globe) until the minimum count is met. Adding
 * photos through the admin panel naturally replaces the duplicates.
 */
const GLOBE_MIN_TILES = 9;
const GLOBE_MAX_TILES = 60;
const GLOBE_COVERAGE = 0.55; // fraction of the sphere the tiles should cover
const TILE_RATIO_MAX = 0.8; // never larger than 80% of the globe radius
const TILE_RATIO_MIN = 0.3; // never smaller than 30% of the globe radius

function buildTiles(images: GalleryImage[]): {
  tiles: Tile[];
  tileRatio: number;
} {
  if (images.length === 0) return { tiles: [], tileRatio: TILE_RATIO_MIN };
  // Clamp the effective tile count for density (see note above).
  const n = Math.min(
    Math.max(images.length, GLOBE_MIN_TILES),
    GLOBE_MAX_TILES
  );
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  // Compress the latitude band slightly so pole tiles don't stick out
  // awkwardly or overflow the stage at large tile sizes.
  const yMax = 0.92;
  const tiles: Tile[] = [];
  for (let i = 0; i < n; i++) {
    const image = images[i % images.length];
    const y = n === 1 ? 0 : yMax - (i / (n - 1)) * 2 * yMax; // yMax → -yMax
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const lat = Math.asin(Math.max(-1, Math.min(1, y)));
    const lon = Math.atan2(x, z);
    tiles.push({ key: image.id + "-" + i, image, lat, lon, x, y, z });
  }
  // Dynamic tile edge / globe radius ratio from the coverage target.
  const tileRatio = Math.min(
    TILE_RATIO_MAX,
    Math.max(TILE_RATIO_MIN, Math.sqrt((4 * Math.PI * GLOBE_COVERAGE) / n))
  );
  return { tiles, tileRatio };
}

export function GalleryGlobe({ images }: { images: GalleryImage[] }) {
  const { tiles, tileRatio } = useMemo(() => buildTiles(images), [images]);

  const [browseOpen, setBrowseOpen] = useState(false);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null);

  // Refs for the rAF loop (avoid re-renders)
  const globeRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const isVisibleRef = useRef(true);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rotateXRef = useRef(-15);
  const rotateYRef = useRef(0);
  const velXRef = useRef(0);
  const velYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number; t: number } | null>(
    null
  );
  const suppressClickRef = useRef(false);
  const focusedRef = useRef<string | null>(null);
  const focusTargetRef = useRef<{ x: number; y: number } | null>(null);

  // Keep focusedRef in sync + compute focus target rotation
  useEffect(() => {
    focusedRef.current = focusedKey;
    if (focusedKey) {
      const t = tiles.find((tt) => tt.key === focusedKey);
      if (t) {
        // To bring a tile's normal to +Z (camera): globalX = lat (deg), globalY = -lon (deg).
        focusTargetRef.current = { x: t.lat / DEG, y: -t.lon / DEG };
      }
    } else {
      focusTargetRef.current = null;
    }
  }, [focusedKey, tiles]);

  // rAF loop: focus lerp / velocity decay / auto-spin + per-tile depth shading.
  // PAUSED when the section is offscreen (IntersectionObserver) to save CPU/memory.
  useEffect(() => {
    if (tiles.length === 0) return;

    // IntersectionObserver — pause rAF when globe is offscreen
    const section = sectionRef.current;
    let io: IntersectionObserver | null = null;
    if (section && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isVisibleRef.current = entry.isIntersecting;
          });
        },
        { rootMargin: "100px" }
      );
      io.observe(section);
    }

    let raf = 0;
    const tick = () => {
      // Skip the heavy per-tile work when offscreen — still schedule
      // next frame so the loop resumes instantly when visible again.
      if (!isVisibleRef.current) {
        raf = requestAnimationFrame(tick);
        return;
      }

      raf = requestAnimationFrame(tick);
      const hasTarget = !!focusTargetRef.current;

      if (hasTarget && focusTargetRef.current) {
        // Lerp toward the focus target.
        const tx = focusTargetRef.current.x;
        const ty = focusTargetRef.current.y;
        const cx = rotateXRef.current;
        const cy = rotateYRef.current;
        let dy = ty - cy;
        // shortest path around the circle
        while (dy > 180) dy -= 360;
        while (dy < -180) dy += 360;
        const dx = tx - cx;
        const ease = 0.12;
        rotateXRef.current = cx + dx * ease;
        rotateYRef.current = cy + dy * ease;
        velXRef.current = 0;
        velYRef.current = 0;
        if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
          rotateXRef.current = tx;
          rotateYRef.current = ty;
        }
      } else if (!isDraggingRef.current) {
        // Velocity decay with friction.
        const vx = velXRef.current;
        const vy = velYRef.current;
        if (Math.abs(vx) > 0.01 || Math.abs(vy) > 0.01) {
          rotateXRef.current += vx;
          rotateYRef.current += vy;
          velXRef.current *= 0.94;
          velYRef.current *= 0.94;
          const clampedX = Math.max(-60, Math.min(60, rotateXRef.current));
          if (clampedX !== rotateXRef.current) {
            rotateXRef.current = clampedX;
            velXRef.current = 0;
          }
        } else {
          // Slow auto-spin (~6°/s)
          rotateYRef.current += 0.1;
        }
      }

      // Apply globe rotation
      if (globeRef.current) {
        globeRef.current.style.transform = `rotateX(${rotateXRef.current.toFixed(
          3
        )}deg) rotateY(${rotateYRef.current.toFixed(3)}deg)`;
      }

      // Per-tile depth shading (opacity / blur / brightness) from world-space Z
      const gx = rotateXRef.current * DEG;
      const gy = rotateYRef.current * DEG;
      const cosX = Math.cos(gx);
      const sinX = Math.sin(gx);
      const cosY = Math.cos(gy);
      const sinY = Math.sin(gy);
      const focusedId = focusedRef.current;
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        const node = tileRefs.current[i];
        if (!node) continue;
        // worldZ = y*sin(gx) + (-x*sin(gy) + z*cos(gy))*cos(gx)
        const worldZ =
          tile.y * sinX + (-tile.x * sinY + tile.z * cosY) * cosX;
        const tNorm = (worldZ + 1) / 2; // 0 (back) → 1 (front)
        const isFocusedTile = focusedId === tile.key;
        const opacity = isFocusedTile ? 1 : 0.5 + 0.5 * tNorm;
        const blur = isFocusedTile ? 0 : (1 - tNorm) * 0.8;
        const brightness = isFocusedTile ? 1.3 : 0.85 + 0.3 * tNorm;
        node.style.opacity = opacity.toFixed(3);
        node.style.filter = `blur(${blur.toFixed(2)}px) brightness(${brightness.toFixed(
          2
        )})`;
        node.style.zIndex = isFocusedTile
          ? "100"
          : Math.round(tNorm * 50).toString();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [tiles]);

  // ── Pointer drag handlers ────────────────────────────────────────
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (focusedRef.current) return; // no drag while focused
    isDraggingRef.current = true;
    suppressClickRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    lastPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
    };
    velXRef.current = 0;
    velYRef.current = 0;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current || !lastPointerRef.current) return;
    const now = performance.now();
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    const dt = Math.max(1, now - lastPointerRef.current.t);
    rotateYRef.current += dx * 0.4;
    rotateXRef.current -= dy * 0.4;
    rotateXRef.current = Math.max(-60, Math.min(60, rotateXRef.current));
    // velocity (deg/frame, ~16ms baseline)
    velYRef.current = dx * 0.4 * (16 / dt);
    velXRef.current = -dy * 0.4 * (16 / dt);
    lastPointerRef.current = { x: e.clientX, y: e.clientY, t: now };
    // suppress click if dragged beyond threshold
    if (dragStartRef.current) {
      const tdx = e.clientX - dragStartRef.current.x;
      const tdy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(tdx, tdy) > 6) suppressClickRef.current = true;
    }
  }, []);

  const endDrag = useCallback((e: React.PointerEvent) => {
    isDraggingRef.current = false;
    lastPointerRef.current = null;
    dragStartRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  const handleTileClick = useCallback((tile: Tile) => {
    if (suppressClickRef.current) return;
    if (focusedRef.current === tile.key) {
      // Already focused → open fullscreen lightbox
      setLightbox(tile.image);
    } else {
      setFocusedKey(tile.key);
      setCaption(tile.image.title ?? "ONE Gallery");
    }
  }, []);

  const exitFocus = useCallback(() => {
    setFocusedKey(null);
    setCaption(null);
  }, []);

  return (
    <section ref={sectionRef} id="gallery" data-tone="gallery" className="relative overflow-hidden py-16 sm:py-24 surface-obsidian grain">
      {/* Atmospheric depth — layered radial gradient + reflective floor + volumetric glow */}
      <div className="pointer-events-none absolute inset-0">
        {/* radial vignette — theme-aware via CSS variable.
            Dark mode: deep obsidian tunnel. Light mode: soft warm ivory. */}
        <div
          className="absolute inset-0 hey-gallery-vignette"
        />
        {/* ambient gold radiance pool behind the globe */}
        <div className="absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 aura-gold" />
        {/* volumetric gold glow from center */}
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.13] blur-[140px]" />
        {/* soft warm secondary glow */}
        <div
          className="absolute left-1/3 top-1/3 h-[300px] w-[300px] rounded-full blur-[100px]"
          style={{ background: "oklch(0.84 0.14 84 / 0.07)" }}
        />
        {/* reflective floor — perspective grid beneath the globe */}
        <div
          className="absolute inset-x-0 bottom-0 h-[40%] opacity-[0.15]"
          style={{
            backgroundImage:
              "linear-gradient(oklch(0.84 0.14 84 / 0.42) 1px, transparent 1px), linear-gradient(90deg, oklch(0.84 0.14 84 / 0.22) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            transform: "perspective(500px) rotateX(72deg)",
            transformOrigin: "bottom",
            maskImage: "linear-gradient(to top, black 5%, transparent 85%)",
            WebkitMaskImage: "linear-gradient(to top, black 5%, transparent 85%)",
          }}
        />
        {/* floor reflection bloom */}
        <div
          className="absolute left-1/2 bottom-[8%] h-40 w-80 -translate-x-1/2 rounded-[50%] blur-[60px]"
          style={{ background: "oklch(0.84 0.14 84 / 0.13)" }}
        />
        {/* fine grain */}
        <div className="absolute inset-0 grain opacity-50" />
      </div>

      {/* Header */}
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionTitle
            index="07 — Gallery"
            eyebrow="A Living Planet of Images"
            title={
              <>
                One surface,{" "}
                <span className="text-gold-gradient italic">
                  a thousand stories.
                </span>
              </>
            }
            subtitle="Drag to rotate the world. Tap any image to bring it into focus."
          />
        </Reveal>
      </div>

      {/* Globe stage */}
      <div className="relative mx-auto mt-12 h-[440px] w-full max-w-3xl sm:mt-16 sm:h-[560px]">
        {/* Ambient glow + wireframe + orbital rings — champagne outer, gold/amber
            inner, with jewel-tone sparkle riders for chromatic depth */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="absolute h-72 w-72 rounded-full bg-gold/[0.14] blur-[100px] sm:h-96 sm:w-96" />
          {/* rose-gold chroma bloom — second-hue ambience */}
          <div
            className="absolute h-64 w-64 rounded-full blur-[90px] sm:h-80 sm:w-80"
            style={{ background: "oklch(0.78 0.1 340 / 0.10)" }}
          />
          {/* viridian whisper — cool jewel counterpoint, very low alpha */}
          <div
            className="absolute h-52 w-52 rounded-full blur-[80px] sm:h-72 sm:w-72"
            style={{ background: "oklch(0.72 0.10 155 / 0.07)" }}
          />
          <div className="absolute h-[300px] w-[300px] rounded-full border border-champagne/20 sm:h-[460px] sm:w-[460px]" />
          <div
            className="absolute h-[340px] w-[340px] rounded-full border border-gold/25 animate-orbit-slow sm:h-[500px] sm:w-[500px]"
            style={{ transform: "rotateX(72deg)" }}
          >
            <span
              aria-hidden
              className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-champagne shadow-[0_0_10px_2px_oklch(0.84_0.14_76/0.75)]"
            />
            <span
              aria-hidden
              className="absolute bottom-[12%] left-[8%] h-1 w-1 rounded-full bg-[oklch(0.72_0.12_165)] shadow-[0_0_8px_2px_oklch(0.72_0.12_165/0.6)]"
            />
          </div>
          <div
            className="absolute h-[360px] w-[360px] rounded-full border border-amber/20 animate-orbit-rev sm:h-[520px] sm:w-[520px]"
            style={{ transform: "rotateX(60deg) rotateZ(30deg)" }}
          >
            <span
              aria-hidden
              className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 translate-y-1/2 rounded-full bg-gold shadow-[0_0_8px_2px_oklch(0.84_0.14_76/0.65)]"
            />
            <span
              aria-hidden
              className="absolute top-[15%] right-[10%] h-1 w-1 rounded-full bg-[oklch(0.75_0.11_10)] shadow-[0_0_8px_2px_oklch(0.75_0.11_10/0.6)]"
            />
          </div>
          <div
            className="absolute h-[280px] w-[280px] rounded-full border border-gold/[0.14] sm:h-[420px] sm:w-[420px]"
            style={{ transform: "rotateY(80deg)" }}
          />
        </div>

        {/* 3D scene */}
        <div className="absolute inset-0 [perspective:1200px]">
          <div
            ref={globeRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
            className="absolute left-1/2 top-1/2 cursor-grab active:cursor-grabbing [--globe-r:140px] sm:[--globe-r:230px]"
            style={{
              transformStyle: "preserve-3d",
              transform: "rotateX(-15deg) rotateY(0deg)",
              width: 0,
              height: 0,
              touchAction: "none",
              // Dynamic tile edge — recomputed from the live image count
              // (see buildTiles). Scales with the responsive globe radius.
              ["--tile" as string]: `calc(var(--globe-r) * ${tileRatio.toFixed(3)})`,
            }}
          >
            {tiles.map((tile, i) => (
              <div
                key={tile.key}
                ref={(el) => {
                  tileRefs.current[i] = el;
                }}
                suppressHydrationWarning
                className="absolute left-0 top-0"
                style={{
                  transformStyle: "preserve-3d",
                  transform: `rotateY(${tile.lon}rad) rotateX(${-tile.lat}rad) translateZ(var(--globe-r))`,
                  width: "var(--tile)",
                  height: "var(--tile)",
                  marginLeft: "calc(var(--tile) / -2)",
                  marginTop: "calc(var(--tile) / -2)",
                  backfaceVisibility: "hidden",
                  willChange: "transform, opacity, filter",
                }}
                onClick={() => handleTileClick(tile)}
              >
                <motion.div
                  className="group relative h-full w-full overflow-hidden rounded-xl border border-gold/40 shadow-luxe"
                  animate={{ scale: focusedKey === tile.key ? 1.35 : 1 }}
                  whileHover={{
                    scale: focusedKey === tile.key ? 1.18 : 1.08,
                  }}
                  transition={{ type: "spring", damping: 18, stiffness: 220 }}
                >
                  <img
                    src={imgUrl(tile.image.url)}
                    alt={tile.image.title ?? ""}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full select-none object-cover"
                  />
                  {/* rich color grading — warm floor + champagne key-light */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[oklch(0.4_0.1_55/0.32)] via-transparent to-[oklch(0.95_0.05_88/0.14)]" />
                  {/* specular glass sheen — appears on hover */}
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,transparent_32%,oklch(0.98_0.04_90/0.28)_48%,transparent_62%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <div
                    className={`absolute inset-0 rounded-xl ring-1 ring-inset transition-colors ${
                      focusedKey === tile.key
                        ? "ring-gold"
                        : "ring-gold/25 group-hover:ring-gold/50"
                    }`}
                  />
                  {focusedKey === tile.key && (
                    <div className="absolute inset-0 rounded-xl shadow-gold-deep" />
                  )}
                </motion.div>
              </div>
            ))}
          </div>
        </div>

        {/* Caption (when a tile is focused) */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
          <AnimatePresence mode="wait">
            {caption && (
              <motion.div
                key={caption}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="pointer-events-auto flex items-center gap-3 rounded-full border border-gold/35 bg-card/80 px-4 py-2 backdrop-blur-md shadow-[0_0_24px_-8px_oklch(0.78_0.15_70/0.5)]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_8px_1px_oklch(0.84_0.14_76/0.6)]" />
                <span className="text-sm font-medium text-foreground">
                  {caption}
                </span>
                <button
                  onClick={exitFocus}
                  className="rounded-full border border-gold/30 px-2.5 py-0.5 text-[0.6rem] uppercase tracking-widest text-muted-foreground transition-colors hover:border-gold/60 hover:text-gold-bright"
                >
                  Back
                </button>
                <button
                  onClick={() => {
                    const tile = tiles.find((t) => t.key === focusedKey);
                    if (tile) setLightbox(tile.image);
                  }}
                  className="btn-gold rounded-full px-2.5 py-0.5 text-[0.6rem] uppercase tracking-widest"
                >
                  View Full
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Drag hint (when not focused) */}
        <AnimatePresence>
          {!caption && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full border border-gold/30 bg-card/75 px-3 py-1.5 backdrop-blur-md"
            >
              <Hand className="h-3.5 w-3.5 text-gold" />
              <span className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                Drag to rotate
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* View all CTA */}
      <div className="mt-12 flex justify-center px-5 sm:mt-14">
        <motion.button
          onClick={() => setBrowseOpen(true)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="btn-gold group relative overflow-hidden rounded-full px-8 py-4 text-sm font-semibold"
        >
          <span className="relative z-10 flex items-center gap-2">
            View All Images
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
          <span className="absolute inset-0 animate-shimmer" />
        </motion.button>
      </div>

      <GalleryBrowseOverlay
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        images={images}
      />

      {/* Fullscreen lightbox — tap a focused tile to see full image */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/95"
              onClick={() => setLightbox(null)}
            />
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              className="relative z-10 max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl"
            >
              <img
                src={imgUrl(lightbox.url)}
                alt={lightbox.title ?? ""}
                loading="eager"
                decoding="async"
                className="max-h-[90vh] w-full object-contain"
              />
              {lightbox.title && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                  <p className="font-display text-sm text-white">{lightbox.title}</p>
                </div>
              )}
              <button
                onClick={() => setLightbox(null)}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-gold/35 bg-card/80 text-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/70 hover:text-gold-bright hover:shadow-[0_0_20px_-4px_oklch(0.78_0.15_70/0.55)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
