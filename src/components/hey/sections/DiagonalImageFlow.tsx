"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import type { GalleryImage } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────
 * DiagonalImageFlow — premium cinematic gallery composition.
 *
 * Multiple layers of images move diagonally across the screen with
 * different sizes, rotations, speeds, depth, and parallax to create
 * a sophisticated 3D-like flowing composition. Layers intentionally
 * OVERLAP for depth — back layers are blurred + transparent, front
 * layers are sharp + prominent. Seamless infinite loop, no resets.
 *
 * Floating typography (NO background box):
 *   Headline: "Our Gallery" — champagne gold (#F4E4BC), bold, geometric
 *   Subtext: "100% AUTHENTIC DEVICES IN ACTION." — metallic silver (#CBD5E1)
 *   Multi-layered text shadows for legibility over photos
 * ────────────────────────────────────────────────────────────────── */

type Layer = {
  images: GalleryImage[];
  duration: number;       // seconds for one full loop
  direction: 1 | -1;      // 1 = down-right, -1 = up-left
  baseSizeMobile: number;
  baseSizeDesktop: number;
  sizeVariation: number;  // ±px random
  rotationRange: number;  // ±deg random
  yOffsetRange: number;   // ±px vertical jitter
  centerY: number;        // % of section height
  opacity: number;
  z: number;
  blur: number;           // px
  scale: number;          // depth scale (front layers larger)
};

const LAYER_CONFIGS: Omit<Layer, "images">[] = [
  // Back layer — far, blurred, slow, transparent
  {
    duration: 60,
    direction: 1,
    baseSizeMobile: 90,
    baseSizeDesktop: 160,
    sizeVariation: 30,
    rotationRange: 8,
    yOffsetRange: 60,
    centerY: 25,
    opacity: 0.3,
    z: 1,
    blur: 3,
    scale: 0.85,
  },
  // Mid-back layer — opposite direction
  {
    duration: 50,
    direction: -1,
    baseSizeMobile: 110,
    baseSizeDesktop: 200,
    sizeVariation: 40,
    rotationRange: 6,
    yOffsetRange: 70,
    centerY: 50,
    opacity: 0.45,
    z: 2,
    blur: 1.5,
    scale: 0.95,
  },
  // Mid-front layer — same direction as back, faster
  {
    duration: 42,
    direction: 1,
    baseSizeMobile: 130,
    baseSizeDesktop: 240,
    sizeVariation: 50,
    yOffsetRange: 80,
    rotationRange: 5,
    centerY: 55,
    opacity: 0.6,
    z: 3,
    blur: 0,
    scale: 1,
  },
  // Front layer — sharp, prominent, fast, opposite direction
  {
    duration: 35,
    direction: -1,
    baseSizeMobile: 150,
    baseSizeDesktop: 280,
    sizeVariation: 60,
    yOffsetRange: 90,
    rotationRange: 4,
    centerY: 75,
    opacity: 0.75,
    z: 4,
    blur: 0,
    scale: 1.1,
  },
];

/** Deterministic pseudo-random so the layout is stable across renders */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

type PositionedImage = {
  image: GalleryImage;
  size: number;
  rotation: number;
  yOffset: number;
};

function buildLayerImages(
  images: GalleryImage[],
  layer: Omit<Layer, "images">,
  layerIdx: number,
  isMobile: boolean
): PositionedImage[] {
  if (images.length === 0) return [];
  const baseSize = isMobile ? layer.baseSizeMobile : layer.baseSizeDesktop;
  // Build enough images to fill ~2.5x viewport width for seamless loop
  const needed = Math.max(8, Math.ceil(30 / Math.max(1, images.length)));
  const rng = seededRandom(layerIdx * 1000 + 42);
  const result: PositionedImage[] = [];
  for (let i = 0; i < needed; i++) {
    const img = images[i % images.length];
    result.push({
      image: img,
      size: baseSize + (rng() - 0.5) * 2 * layer.sizeVariation,
      rotation: (rng() - 0.5) * 2 * layer.rotationRange,
      yOffset: (rng() - 0.5) * 2 * layer.yOffsetRange,
    });
  }
  return result;
}

export function DiagonalImageFlow({ images }: { images: GalleryImage[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Track viewport size for responsive image sizing
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Parallax: track how far the section is through the viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const progress = Math.max(
          0,
          Math.min(1, 1 - (rect.bottom + 100) / (vh + rect.height + 200))
        );
        setScrollProgress(progress);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Build positioned images for each layer (rebuilt when isMobile changes)
  const layers = useMemo(() => {
    if (images.length === 0) return [];
    return LAYER_CONFIGS.map((cfg, idx) => ({
      ...cfg,
      images: buildLayerImages(images, cfg, idx, isMobile),
    }));
  }, [images, isMobile]);

  if (images.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative h-[62vh] min-h-[440px] overflow-hidden sm:h-[70vh] sm:min-h-[520px]" data-tone="flow"
      aria-label="Gallery preview"
    >
      {/* ─── Cinematic ambient backdrop ───
          Vignette + layered gold radiance for depth behind all layers.
          In light mode the ATELIER CLAIR block adds a warm champagne
          ground + burgundy/plum blooms on the section root itself. */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="aura-gold absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        />
        <div
          className="absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
          style={{
            background:
              "radial-gradient(circle, oklch(0.65 0.15 22 / 0.05), oklch(0.72 0.12 155 / 0.04) 55%, transparent 80%)",
          }}
        />
      </div>

      {/* ─── Multi-layer diagonal image flow ─── */}
      {layers.map((layer, layerIdx) => {
        const baseSize = isMobile ? layer.baseSizeMobile : layer.baseSizeDesktop;
        // Track width = images × (avg size + gap), doubled for seamless loop
        const trackWidth = layer.images.length * (baseSize + 20);
        // Parallax: different layers move at different rates
        const parallaxY = (scrollProgress - 0.5) * (layerIdx + 1) * 15 * (layerIdx % 2 === 0 ? 1 : -1);
        const animName = layer.direction === 1 ? "diag-dr" : "diag-ul";

        return (
          <div
            key={layerIdx}
            className="absolute inset-0"
            style={{
              zIndex: layer.z,
              opacity: layer.opacity,
              filter: layer.blur > 0 ? `blur(${layer.blur}px)` : undefined,
              transform: `translateY(${parallaxY}px)`,
            }}
          >
            <div
              className="absolute flex items-center"
              style={{
                top: `${layer.centerY}%`,
                left: 0,
                gap: "20px",
                width: `${trackWidth * 2}px`,
                transform: "translateY(-50%)",
                animation: `${animName} ${layer.duration}s linear infinite`,
                willChange: "transform",
              }}
            >
              {/* Render images twice for seamless loop */}
              {[...layer.images, ...layer.images].map((pos, i) => (
                <div
                  key={i}
                  className="flow-tile relative shrink-0 overflow-hidden rounded-xl sm:rounded-2xl"
                  style={{
                    width: `${pos.size}px`,
                    height: `${pos.size * 1.3}px`,
                    transform: `rotate(${pos.rotation}deg) translateY(${pos.yOffset}px) scale(${layer.scale})`,
                    boxShadow:
                      "0 0 0 1px oklch(0.85 0.13 84 / 0.25), 0 18px 50px -12px oklch(0 0 0 / 0.75), 0 12px 44px -16px oklch(0.78 0.15 84 / 0.16), 0 10px 40px -14px oklch(0.76 0.1 340 / 0.18)",
                  }}
                >
                  <img
                    src={pos.image.url}
                    alt={pos.image.title ?? ""}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  {/* depth gradient for controlled contrast */}
                  <div className="flow-veil pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/15" />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* ─── Floating typography overlay (NO background box) ───
          The .gallery-scrim layer is transparent in dark mode; in light
          mode it becomes a soft champagne halo so the headline stays
          legible over the bright imagery. The kicker below is a
          light-mode-only enrichment (display:none in dark). */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-5 text-center">
        <div
          aria-hidden="true"
          className="gallery-scrim absolute left-1/2 top-1/2 h-[70%] w-[min(90%,640px)] -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
        />
        <p className="flow-kicker" aria-hidden="true">
          The ONE Gallery · In Focus
        </p>
        <h2
          className="hey-gallery-headline"
          style={{
            fontFamily: "var(--font-playfair), Georgia, serif",
            fontSize: "clamp(32px, 7vw, 64px)",
            fontWeight: 700,
            letterSpacing: "-0.02em",
            lineHeight: 1.05,
          }}
        >
          Our Gallery
        </h2>
        <p
          className="hey-gallery-subtext sm:text-sm"
          style={{
            fontFamily: "var(--font-hanken), system-ui, sans-serif",
            fontSize: "11px",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.24em",
            marginTop: "14px",
          }}
        >
          100% Authentic Devices in Action
        </p>
        {/* Decorative engraved gold rule — bright center specular */}
        <div
          className="divider-gold mt-5"
          style={{
            width: "clamp(40px, 12vw, 80px)",
          }}
        />
      </div>

      {/* ─── Edge fades for cinematic blending ─── */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-5 h-32 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-5 h-32 bg-gradient-to-t from-background to-transparent" />
      {/* Side fades so images enter/exit softly */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-5 w-20 bg-gradient-to-r from-background to-transparent sm:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-5 w-20 bg-gradient-to-l from-background to-transparent sm:w-32" />

      {/* ─── CSS keyframes for TRUE diagonal movement ───
          Each direction combines X + Y translation so images move
          diagonally. The -50% X creates the seamless loop (track is
          doubled). The Y offset adds the diagonal component. */}
      <style jsx>{`
        @keyframes diag-dr {
          0% {
            transform: translate(0, -50%);
          }
          100% {
            transform: translate(-50%, calc(-50% + 60px));
          }
        }
        @keyframes diag-ul {
          0% {
            transform: translate(-50%, calc(-50% + 60px));
          }
          100% {
            transform: translate(0, -50%);
          }
        }
      `}</style>
    </section>
  );
}
