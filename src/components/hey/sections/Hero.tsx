"use client";

import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  AnimatePresence,
} from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { OriginalOnly } from "@/components/hey/OriginalOnly";
import { formatETB } from "@/lib/brand";
import { imgUrl } from "@/lib/img";
import type { Product } from "@/lib/types";

type Img = { id: string; url: string; title: string | null };

/* ═══════════════════════════════════════════════════════════════════
 * LogoLoader — plays once on first page load.
 *
 * Shows the HEY logo centered on a full-screen dark background.
 * The logo scales in from 0 with a spring, holds for a moment with a
 * subtle 3D tilt, then scales up and fades out — revealing the website
 * underneath. Uses sessionStorage so it only plays once per session
 * (refreshing in the same tab won't replay it).
 * ═══════════════════════════════════════════════════════════════════ */
function LogoLoader({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // Only play once per session
    if (sessionStorage.getItem("hey-loader-played")) {
      setShow(false);
      onDone();
      return;
    }
    sessionStorage.setItem("hey-loader-played", "true");

    // Total animation duration: ~2.8s
    const timer = setTimeout(() => {
      setShow(false);
      onDone();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-background"
        >
          {/* Ambient glow behind logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="absolute h-64 w-64 rounded-full blur-[80px]"
            style={{ background: "oklch(0.84 0.14 84 / 0.16)" }}
          />

          {/* Logo with 3D entrance */}
          <motion.div
            initial={{ scale: 0, rotateY: -180, opacity: 0 }}
            animate={{
              scale: 1,
              rotateY: 0,
              opacity: 1,
            }}
            transition={{
              duration: 1.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ perspective: 1000, transformStyle: "preserve-3d" }}
            className="relative"
          >
            <motion.div
              animate={{
                scale: [1, 1.05, 1],
                rotateY: [0, 10, -10, 0],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-gold/45 shadow-bronze sm:h-32 sm:w-32"
              style={{ transformStyle: "preserve-3d" }}
            >
              <img
                src={BRAND.logo}
                alt="ONE Mobile"
                decoding="async"
                className="h-full w-full object-contain p-2"
              />
            </motion.div>
          </motion.div>

          {/* Expand + fade out */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.8, duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
            className="absolute"
          >
            <motion.div
              animate={{ scale: [1, 1.3, 3], opacity: [1, 0.5, 0] }}
              transition={{ delay: 2.0, duration: 0.8, ease: "easeIn" }}
              className="h-28 w-28 rounded-full border border-gold/35 sm:h-32 sm:w-32"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ═══════════════════════════════════════════════════════════════════
 * InteractiveLogo3D — 3D logo that tilts based on pointer position.
 *
 * Works on ALL devices:
 *   - Desktop: tracks mouse position, tilts toward cursor
 *   - Mobile: tracks touch position (finger drag), tilts toward finger
 *   - Idle: gentle auto-rotation so it always feels alive
 * The logo has a continuous float, bronze glow, and metallic shine.
 * ═══════════════════════════════════════════════════════════════════ */
function InteractiveLogo3D({ size = "lg" }: { size?: "md" | "lg" }) {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const [interacting, setInteracting] = useState(false);

  // Smooth spring for the tilt
  const springX = useSpring(rotateX, { stiffness: 150, damping: 20 });
  const springY = useSpring(rotateY, { stiffness: 150, damping: 20 });

  const containerRef = useRef<HTMLDivElement>(null);

  // Unified pointer handler — works for both mouse AND touch
  function handlePointerMove(e: React.PointerEvent) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    rotateY.set(Math.max(-25, Math.min(25, dx * 25)));
    rotateX.set(Math.max(-25, Math.min(25, -dy * 25)));
  }

  function handlePointerEnter() {
    setInteracting(true);
  }

  function handlePointerLeave() {
    setInteracting(false);
    rotateX.set(0);
    rotateY.set(0);
  }

  // Even smaller — compact but visible
  const sizeClasses =
    size === "lg"
      ? "h-20 w-20 sm:h-24 sm:w-24"
      : "h-16 w-16 sm:h-20 sm:w-20";

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 600, touchAction: "none" }}
      className="relative cursor-pointer"
    >
      {/* Glow — same size as logo */}
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute inset-0 rounded-full blur-xl ${sizeClasses}`}
        style={{
          background:
            "radial-gradient(circle at 50% 45%, oklch(0.84 0.14 84 / 0.26) 0%, oklch(0.76 0.11 8 / 0.14) 55%, transparent 78%)",
        }}
      />

      {/* 3D Logo — fast coin-flip style rotation.
          Two layers back-to-back so the logo is always readable:
          front layer shows the logo, back layer (rotateY 180°) shows
          a mirrored copy so when the coin flips, you still see the logo. */}
      <motion.div
        animate={
          interacting
            ? { scale: 1.1 }
            : {
                rotateY: [0, -180, -360],
                scale: [1, 1.12, 1],
              }
        }
        transition={
          interacting
            ? { duration: 0.3 }
            : {
                rotateY: {
                  duration: 2.5,
                  repeat: Infinity,
                  ease: [0.4, 0, 0.2, 1],
                },
                scale: {
                  duration: 1.25,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }
        }
        style={
          interacting
            ? {
                rotateX: springX,
                rotateY: springY,
                transformStyle: "preserve-3d",
              }
            : { transformStyle: "preserve-3d" }
        }
        className={`relative ${sizeClasses} rounded-full border-2 border-gold/60 bg-black/40 shadow-bronze`}
      >
        {/* Front face — the logo */}
        <div className="absolute inset-0 overflow-hidden rounded-full" style={{ backfaceVisibility: "hidden" }}>
          <img
            src={BRAND.logo}
            alt="ONE Mobile logo"
            className="h-full w-full object-contain p-1.5"
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 40%, transparent 60%, rgba(255,255,255,0.08) 100%)",
            }}
          />
        </div>
        {/* Back face — mirrored logo so it's readable when flipped */}
        <div
          className="absolute inset-0 overflow-hidden rounded-full"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <img
            src={BRAND.logo}
            alt="ONE Mobile logo"
            className="h-full w-full scale-x-[-1] object-contain p-1.5"
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "linear-gradient(225deg, rgba(255,255,255,0.15) 0%, transparent 40%, transparent 60%, rgba(255,255,255,0.08) 100%)",
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}

/** Premium product card that flanks the central logo. */
function FlankingProduct({
  product,
  side,
  index,
  onOpenProduct,
}: {
  product: Product | null;
  side: "left" | "right";
  index: number;
  onOpenProduct?: (p: Product) => void;
}) {
  const [hovered, setHovered] = useState(false);

  if (!product) {
    const placeholderClass = side === "left" ? "left-[14%]" : "right-[14%]";
    return (
      <div
        className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 lg:block ${placeholderClass}`}
        style={{ perspective: "1200px" }}
      >
        <div
          className="h-[275px] w-[195px] rounded-2xl border border-gold/15 bg-card/30"
          style={{
            transform: `rotateY(${side === "left" ? -30 : 30}deg) rotateX(4deg)`,
            transformOrigin: side === "left" ? "left center" : "right center",
            transformStyle: "preserve-3d",
          }}
        />
      </div>
    );
  }

  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  const positionClass = side === "left" ? "left-[14%]" : "right-[14%]";
  const slideOff = side === "left" ? "-100vw" : "100vw";

  return (
    <div
      className={`absolute top-1/2 hidden -translate-y-1/2 lg:block ${positionClass}`}
      style={{ perspective: "1400px", zIndex: 5 }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={product.id}
          initial={{ x: slideOff }}
          animate={{ x: 0 }}
          exit={{ x: slideOff, transition: { duration: 0.5, ease: [0.4, 0, 1, 1] } }}
          transition={{ x: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}
          style={{ transformStyle: "preserve-3d" }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onClick={() => onOpenProduct?.(product)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenProduct?.(product);
            }
          }}
          aria-label={`View ${product.name}`}
        >
          <motion.div
            animate={{
              rotateY: side === "left" ? (hovered ? -10 : -30) : hovered ? 10 : 30,
              rotateX: hovered ? 0 : 4,
              y: hovered ? -8 : 0,
              scale: hovered ? 1.04 : 1,
            }}
            transition={{ type: "spring", stiffness: 200, damping: 22 }}
            style={{
              transformStyle: "preserve-3d",
              transformOrigin: side === "left" ? "left center" : "right center",
            }}
            className="card-luxe border-gold-hairline group relative h-[275px] w-[195px] cursor-pointer overflow-hidden rounded-2xl"
          >
        <div
          className="pointer-events-none absolute -inset-8 rounded-full opacity-60 blur-3xl transition-opacity duration-500 group-hover:opacity-90"
          style={{
            background:
              "radial-gradient(circle at 50% 40%, oklch(0.84 0.14 84 / 0.3), oklch(0.76 0.11 8 / 0.1) 55%, transparent 72%)",
          }}
        />
        <div className="absolute inset-0">
          {product.image && (
            <img
              src={imgUrl(product.image)}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />
          <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-gold/40" />
        </div>
        <div
          className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-gold/60 bg-black/55 px-2.5 py-1 shadow-[0_0_14px_-4px_oklch(0.84_0.14_76/0.55)] backdrop-blur-md"
          style={{ transform: "translateZ(40px)" }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold-bright shadow-[0_0_8px_oklch(0.92_0.08_84/1)]" />
          <span className="font-mono text-[0.5rem] uppercase tracking-[0.25em] text-champagne">
            Premium
          </span>
        </div>
        {hasDiscount && (
          <div
            className="absolute right-3 top-3 rounded-full bg-[oklch(0.62_0.22_25)] px-2 py-0.5 font-mono text-[0.5rem] font-bold text-white"
            style={{ transform: "translateZ(40px)" }}
          >
            -{Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)}%
          </div>
        )}
        <div
          className="absolute inset-x-0 bottom-0 p-4"
          style={{ transform: "translateZ(30px)" }}
        >
          {product.subBrand && (
            <div className="mb-1.5 font-mono text-[0.5rem] uppercase tracking-[0.25em] text-champagne/85">
              {product.subBrand}
            </div>
          )}
          <h3 className="line-clamp-2 font-display text-base font-medium leading-tight text-white">
            {product.name}
          </h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold tabular-nums text-gold-gradient drop-shadow-[0_1px_10px_oklch(0.84_0.14_76/0.25)]">
              {formatETB(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-[0.65rem] text-muted-foreground line-through">
                {formatETB(product.oldPrice!)}
              </span>
            )}
          </div>
        </div>
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              "linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)",
          }}
        />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Compact premium product card for the mobile hero. */
function MobileProductCard({
  product,
  side,
  onOpenProduct,
}: {
  product: Product;
  side: "left" | "right";
  onOpenProduct?: (p: Product) => void;
}) {
  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  const slideOff = side === "left" ? "-100vw" : "100vw";

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={product.id}
        initial={{ x: slideOff }}
        animate={{ x: 0 }}
        exit={{ x: slideOff, transition: { duration: 0.5, ease: [0.4, 0, 1, 1] } }}
        transition={{ x: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}
        className="relative w-[36%] max-w-[130px] shrink-0"
        style={{ perspective: "800px" }}
        onClick={() => onOpenProduct?.(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenProduct?.(product);
          }
        }}
        aria-label={`View ${product.name}`}
      >
          <div
          className="card-luxe border-gold-hairline relative cursor-pointer overflow-hidden rounded-xl active:scale-95"
          style={{
            transform: `rotateY(${side === "left" ? -30 : 30}deg)`,
            transformStyle: "preserve-3d",
            transformOrigin: side === "left" ? "left center" : "right center",
            transition: "transform 0.2s ease",
          }}
        >
        <div className="relative aspect-[3/4] w-full overflow-hidden">
          {product.image && (
            <img
              src={imgUrl(product.image)}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
          <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-gold/40" />
          <div className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full border border-gold/60 bg-black/55 px-1.5 py-0.5 shadow-[0_0_12px_-4px_oklch(0.84_0.14_76/0.5)] backdrop-blur-md">
            <span className="h-1 w-1 rounded-full bg-gold-bright shadow-[0_0_7px_oklch(0.92_0.08_84/1)]" />
            <span className="font-mono text-[0.4rem] uppercase tracking-[0.2em] text-champagne">
              Premium
            </span>
          </div>
          {hasDiscount && (
            <div className="absolute right-1.5 top-1.5 rounded-full bg-[oklch(0.62_0.22_25)] px-1.5 py-0.5 font-mono text-[0.4rem] font-bold text-white">
              -{Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)}%
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-2">
            {product.subBrand && (
              <div className="mb-0.5 font-mono text-[0.4rem] uppercase tracking-[0.2em] text-champagne/85">
                {product.subBrand}
              </div>
            )}
            <h3 className="line-clamp-2 font-display text-[0.7rem] font-medium leading-tight text-white">
              {product.name}
            </h3>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-[0.8rem] font-bold tabular-nums text-champagne drop-shadow-[0_0_10px_oklch(0.84_0.14_76/0.35)]">
                {formatETB(product.price)}
              </span>
            </div>
          </div>
        </div>
      </div>
      </motion.div>
    </AnimatePresence>
  );
}

export function Hero({
  images,
  products = [],
  onOpenProduct,
}: {
  images: Img[];
  products?: Product[];
  onOpenProduct?: (p: Product) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const yText = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const opacityText = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const scaleOrbit = useTransform(scrollYProgress, [0, 1], [1, 0.7]);
  const orbitOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // No loader — content shows immediately for fast load

  // ── Premium flanking products ───────────────────────────────────────
  const premiumPool = useMemo(() => {
    if (!products.length) return [] as Product[];
    return [...products]
      .filter((p) => p.image)
      .sort((a, b) => (b.price ?? 0) - (a.price ?? 0))
      .slice(0, 12);
  }, [products]);

  const [pairIdx, setPairIdx] = useState(0);

  useEffect(() => {
    if (premiumPool.length < 2) return;
    const id = setInterval(() => {
      setPairIdx((i) => i + 1);
    }, 5000);
    return () => clearInterval(id);
  }, [premiumPool.length]);

  const leftProduct = premiumPool.length > 0
    ? premiumPool[(pairIdx * 2) % premiumPool.length]
    : null;
  const rightProduct = premiumPool.length > 1
    ? premiumPool[(pairIdx * 2 + 1) % premiumPool.length]
    : null;

  return (
    <>
      <section
      ref={ref}
      className="relative grain min-h-[100svh] w-full overflow-hidden surface-obsidian" data-tone="hero"
      id="top"
    >
      {/* 3D premium background layers */}
      <div className="pointer-events-none absolute inset-0">
        {/* ═══ Luxury light-mode texture layers ═══
            These render ONLY in light mode (CSS scoped to .light).
            In dark mode they are transparent + 0 opacity, so they
            add zero visual weight. Layered back-to-front:
            base → dotgrid → glow-tr → glow-bl → grain. */}
        <div className="hey-hero-lux-base absolute inset-0" />
        <div className="hey-hero-lux-dotgrid absolute inset-0" />
        <div className="hey-hero-lux-glow-tr absolute inset-0" />
        <div className="hey-hero-lux-glow-bl absolute inset-0" />
        <div className="hey-hero-lux-grain absolute inset-0" />
        {/* ═══ Visible textured lines (both light & dark mode) ═══
            Three layered grids + a diagonal hatch, masked to fade
            near the center so the logo and product cards breathe.
            See `.hey-hero-lux-lines` in globals.css for full spec. */}
        <div className="hey-hero-lux-lines absolute inset-0" />
        <div className="hey-hero-bloom-desktop absolute inset-0 hidden lg:block" />
        <div className="hey-hero-bloom-mobile absolute inset-0 lg:hidden" />
        <div
          className="absolute inset-x-0 bottom-0 h-[55%] opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(oklch(0.84 0.14 84 / 0.5) 1px, transparent 1px), linear-gradient(90deg, oklch(0.84 0.14 84 / 0.3) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            transform: "perspective(700px) rotateX(68deg)",
            transformOrigin: "bottom",
            maskImage: "linear-gradient(to top, black 10%, transparent 90%)",
            WebkitMaskImage: "linear-gradient(to top, black 10%, transparent 90%)",
          }}
        />
        {[
          { size: 180, left: "8%", top: "18%", dur: 9, delay: 0, tint: "oklch(0.7 0.11 84 / 0.2)" },
          { size: 120, left: "82%", top: "28%", dur: 11, delay: 1.5, tint: "oklch(0.8 0.015 250 / 0.11)" },
          { size: 220, left: "72%", top: "68%", dur: 13, delay: 0.8, tint: "oklch(0.66 0.11 55 / 0.17)" },
          { size: 90, left: "18%", top: "72%", dur: 8, delay: 2.2, tint: "oklch(0.68 0.12 45 / 0.14)" },
        ].map((o, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: o.size,
              height: o.size,
              left: o.left,
              top: o.top,
              background: `radial-gradient(circle at 35% 35%, ${o.tint}, oklch(0.84 0.14 84 / 0.08) 40%, transparent 70%)`,
              filter: "blur(8px)",
            }}
            animate={{ y: [0, -22, 0], x: [0, 8, 0], opacity: [0.6, 1, 0.6] }}
            transition={{
              duration: o.dur,
              repeat: Infinity,
              ease: "easeInOut",
              delay: o.delay,
            }}
          />
        ))}
        {/* Bottom fade — transparent so the starlight ceiling passes
            seamlessly from the hero into the next section. */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
      </div>

      {/* ═══ Mobile hero — logo BETWEEN two premium product cards ═══ */}
      <div className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-4 py-16 lg:hidden">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="mb-7 flex w-full max-w-sm items-center justify-center gap-2"
        >
          {leftProduct && <MobileProductCard product={leftProduct} side="left" onOpenProduct={onOpenProduct} />}

          {/* Center logo — sits between the two product cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-1 shrink-0"
          >
            <div
              className="absolute inset-0 rounded-full blur-2xl"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, oklch(0.84 0.14 84 / 0.28) 0%, oklch(0.76 0.11 8 / 0.13) 58%, transparent 78%)",
              }}
            />
            <div
              className="relative h-20 w-20 overflow-hidden rounded-full border border-transparent shadow-bronze"
              style={{
                background:
                  "linear-gradient(oklch(0.10 0.03 55 / 0.4), oklch(0.10 0.03 55 / 0.4)) padding-box, linear-gradient(135deg, oklch(0.92 0.05 88) 0%, oklch(0.80 0.12 84) 50%, oklch(0.66 0.12 55) 100%) border-box",
              }}
            >
              <img
                src={BRAND.logo}
                alt="ONE Mobile"
                className="h-full w-full object-contain p-1.5"
              />
            </div>
          </motion.div>

          {rightProduct && <MobileProductCard product={rightProduct} side="right" onOpenProduct={onOpenProduct} />}
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="mb-2 font-mono text-[0.55rem] uppercase tracking-[0.3em] text-gold"
        >
          <OriginalOnly size="sm" variant={0} /> · Addis Ababa
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center font-display text-[clamp(2.2rem,11vw,3.5rem)] font-normal leading-[0.92] tracking-tight"
        >
          <span className="text-gold-gradient">100%</span>
          <br />
          <span className="text-foreground drop-shadow-[0_2px_18px_oklch(0.84_0.14_76/0.12)]">Trusted.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.7 }}
          className="mt-4 max-w-xs text-center text-xs leading-relaxed text-muted-foreground"
        >
          iPhones, Samsung & premium mobile tech.
          Phone exchange. Weekly prices.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.7 }}
          className="mt-6 flex items-center gap-3"
        >
          <a
            href="#products"
            className="btn-gold rounded-full px-5 py-2.5 text-xs font-semibold active:scale-95"
          >
            Browse Products
          </a>
          <a
            href="#contact"
            className="rounded-full border border-gold/45 px-5 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-gold/70 hover:bg-gold/10 hover:text-gold"
          >
            Visit Store
          </a>
        </motion.div>
      </div>

      {/* ═══ Desktop hero — 3D logo center, flanking product cards ═══ */}
      <motion.div
        style={{ scale: scaleOrbit, opacity: orbitOpacity }}
        className="relative z-10 hidden min-h-[100svh] items-center justify-center lg:flex"
      >
        <FlankingProduct product={leftProduct} side="left" index={0} onOpenProduct={onOpenProduct} />
        <FlankingProduct product={rightProduct} side="right" index={1} onOpenProduct={onOpenProduct} />

        <div className="relative h-[min(72vw,680px)] w-[min(72vw,680px)]">
          {/* ambient gold radiance pool — breathing warm light behind the orbit */}
          <div
            aria-hidden
            className="aura-gold animate-glow-breathe motion-reduce:animate-none pointer-events-none absolute inset-[6%] rounded-full"
          />
          {/* pulse ring */}
          <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/40 animate-pulse-ring" />

          {/* center logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ zIndex: 10 }}
          >
            <div className="relative">
              <div
                className="absolute inset-0 rounded-full blur-2xl"
                style={{
                  background:
                    "radial-gradient(circle at 50% 42%, oklch(0.84 0.14 84 / 0.34) 0%, oklch(0.76 0.11 8 / 0.15) 58%, transparent 78%)",
                }}
              />
              <div
                className="relative h-32 w-32 animate-float rounded-full border border-transparent shadow-bronze sm:h-40 sm:w-40"
                style={{
                  background:
                    "linear-gradient(oklch(0.10 0.03 55 / 0.4), oklch(0.10 0.03 55 / 0.4)) padding-box, linear-gradient(135deg, oklch(0.92 0.05 88) 0%, oklch(0.80 0.12 84) 50%, oklch(0.66 0.12 55) 100%) border-box",
                }}
              >
                <img
                  src={BRAND.logo}
                  alt="ONE Mobile logo"
                  className="h-full w-full rounded-full object-contain p-2"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Desktop headline overlay */}
      <motion.div
        style={{ y: yText, opacity: opacityText }}
        className="pointer-events-none absolute inset-x-0 bottom-[10%] z-20 hidden flex-col items-center px-6 text-center lg:flex"
      >
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.9 }}
          className="mb-4 font-mono text-[0.7rem] uppercase tracking-[0.4em] text-gold/90"
        >
          <OriginalOnly size="sm" variant={3} /> · Addis Ababa · Ethiopia
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
          }}
          transition={{ delay: 0.5, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-4xl leading-[0.95] tracking-tight text-foreground sm:text-6xl md:text-7xl"
        >
          <span className="text-gold-gradient">100%</span> Trusted.
          <br />
          Always ONE.
        </motion.h1>
      </motion.div>

      {/* scroll cue — desktop only */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        style={{ opacity: orbitOpacity }}
        className="absolute inset-x-0 bottom-6 z-20 hidden flex-col items-center gap-2 lg:flex"
      >
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-gold/70">
          Scroll
        </span>
        <div className="border-gold-hairline flex h-9 w-5 justify-center rounded-full pt-1.5">
          <motion.span
            animate={{ y: [0, 8, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="h-1.5 w-1 rounded-full bg-gold shadow-[0_0_8px_oklch(0.84_0.14_76/0.9)]"
          />
        </div>
      </motion.div>
    </section>
    </>
  );
}
