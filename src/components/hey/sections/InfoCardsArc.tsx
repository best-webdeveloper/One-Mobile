"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ClipboardList,
  BadgePercent,
  Building2,
  Mic,
  Send,
  RefreshCw,
  Crown,
  Globe2,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import type { InfoCard } from "@/lib/types";
import { SectionTitle, Eyebrow } from "@/components/hey/primitives";

const ICONS: Record<string, LucideIcon> = {
  "shield-check": ShieldCheck,
  "clipboard-list": ClipboardList,
  "badge-percent": BadgePercent,
  "building-2": Building2,
  mic: Mic,
  send: Send,
  "refresh-cw": RefreshCw,
  crown: Crown,
  "globe-2": Globe2,
};

// Five distinct texture families — no two cards identical.
// Each keeps its material character, now finished in the warm gold family,
// and carries ONE jewel accent (cycled per texture) so the arc reads as a
// jewelry case: gold anchor, emerald, garnet, rose, plum companions.
const TEXTURES = [
  {
    // brushed gold metal — ALWAYS dark card, needs light text in both themes
    bg: "linear-gradient(140deg, oklch(0.43 0.02 78), oklch(0.24 0.01 78))",
    overlay:
      "repeating-linear-gradient(115deg, oklch(0.85 0.13 84 / 0.07) 0 2px, transparent 2px 5px)",
    border: "border-gold/30",
    text: "text-white",
    accent: "text-champagne",
    jewelVar: "var(--gold)",
    jewelText: "",
  },
  {
    // matte paper / ivory
    bg: "linear-gradient(140deg, oklch(0.93 0 78), oklch(0.84 0.01 78))",
    overlay:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.25'/%3E%3C/svg%3E\")",
    border: "border-gold/40",
    text: "text-[oklch(0.18_0.01_60)]",
    accent: "text-[oklch(0.52_0.13_55)]",
    jewelVar: "var(--jewel-emerald)",
    jewelText: "text-jewel-emerald",
  },
  {
    // dark glass with a warm gold bloom — ALWAYS dark card, needs light text in both themes
    bg: "linear-gradient(140deg, oklch(0.24 0.01 78 / 0.85), oklch(0.15 0 78 / 0.92))",
    overlay:
      "radial-gradient(120% 80% at 20% 0%, oklch(0.84 0.14 84 / 0.2), transparent 50%)",
    border: "border-gold/25",
    text: "text-white",
    accent: "text-champagne",
    jewelVar: "var(--jewel-garnet)",
    jewelText: "text-jewel-garnet",
  },
  {
    // marble — warmed champagne veins
    bg: "linear-gradient(140deg, oklch(0.9 0 78), oklch(0.75 0.01 78))",
    overlay:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cpath d='M0 40 Q50 80 100 50 T200 60' stroke='oklch(0.55 0.02 78 / 0.3)' fill='none' stroke-width='1.5'/%3E%3Cpath d='M0 120 Q60 100 120 140 T200 130' stroke='oklch(0.55 0.02 78 / 0.26)' fill='none' stroke-width='1.2'/%3E%3C/svg%3E\")",
    border: "border-gold/40",
    text: "text-[oklch(0.2_0.01_60)]",
    accent: "text-[oklch(0.52_0.13_55)]",
    jewelVar: "var(--jewel-rose)",
    jewelText: "text-jewel-rose",
  },
  {
    // carbon fiber dark — warm-tinted weave. ALWAYS dark card, needs light text in both themes
    bg: "repeating-conic-gradient(oklch(0.21 0 78) 0deg 3deg, oklch(0.14 0 78) 3deg 6deg)",
    overlay:
      "radial-gradient(80% 60% at 50% 0%, oklch(0.84 0.14 84 / 0.14), transparent 60%)",
    border: "border-gold/25",
    text: "text-white",
    accent: "text-champagne",
    jewelVar: "var(--jewel-plum)",
    jewelText: "text-jewel-plum",
  },
];

// Arc positions: index → { x, y, scale, rotate, opacity, blur }
const POSITIONS = [
  { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, blur: 0, z: 40 }, // center
  { x: -240, y: 30, scale: 0.82, rotate: -8, opacity: 0.85, blur: 0.5, z: 30 },
  { x: 240, y: 30, scale: 0.82, rotate: 8, opacity: 0.85, blur: 0.5, z: 30 },
  { x: -420, y: 70, scale: 0.68, rotate: -15, opacity: 0.6, blur: 1, z: 20 },
  { x: 420, y: 70, scale: 0.68, rotate: 15, opacity: 0.6, blur: 1, z: 20 },
  { x: -560, y: 110, scale: 0.55, rotate: -22, opacity: 0.4, blur: 2, z: 10 },
  { x: 560, y: 110, scale: 0.55, rotate: 22, opacity: 0.4, blur: 2, z: 10 },
];

const MOBILE_POSITIONS = [
  { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, blur: 0, z: 40 },
  { x: -150, y: 20, scale: 0.82, rotate: -6, opacity: 0.7, blur: 0.5, z: 30 },
  { x: 150, y: 20, scale: 0.82, rotate: 6, opacity: 0.7, blur: 0.5, z: 30 },
  { x: -270, y: 50, scale: 0.66, rotate: -12, opacity: 0.4, blur: 1.5, z: 20 },
  { x: 270, y: 50, scale: 0.66, rotate: 12, opacity: 0.4, blur: 1.5, z: 20 },
];

export function InfoCardsArc({ cards }: { cards: InfoCard[] }) {
  const [center, setCenter] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const positions = isMobile ? MOBILE_POSITIONS : POSITIONS;
  const visibleCount = positions.length;
  const n = cards.length;

  const go = useCallback(
    (dir: number) => {
      setCenter((c) => (c + dir + n) % Math.max(n, 1));
    },
    [n]
  );

  // auto-advance
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => setCenter((c) => (c + 1) % n), 5200);
    return () => clearInterval(id);
  }, [n]);

  if (!n) return null;
  const active = cards[center];

  const getCard = (offset: number) => {
    const pos = positions[Math.abs(offset)];
    if (!pos) return null;
    const idx = (center + offset + n) % n;
    const card = cards[idx];
    const texture = TEXTURES[idx % TEXTURES.length];
    const Icon = (card.icon && ICONS[card.icon]) || ShieldCheck;
    return { card, texture, Icon, pos, offset };
  };

  const slots: ({ card: InfoCard; texture: (typeof TEXTURES)[number]; Icon: LucideIcon; pos: (typeof positions)[number]; offset: number } | null)[] = [];
  for (let i = 0; i < visibleCount; i++) {
    const offset = i <= Math.floor(visibleCount / 2) ? i : i - visibleCount;
    slots.push(getCard(offset));
  }

  return (
    <section className="surface-obsidian grain relative isolate overflow-hidden py-16 sm:py-24" data-tone="infoarc">
      {/* ambient glow following active accent */}
      <motion.div
        key={`glow-${active.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[60vh] w-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-[120px]"
      />
      {/* ambient gold radiance pool */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[44rem] w-[44rem] -translate-x-1/2 -translate-y-1/2 aura-gold" />
      {/* tiny particles */}
      <div className="pointer-events-none absolute inset-0">
        {[...Array(12)].map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-champagne/60 shadow-[0_0_6px_1px_oklch(0.84_0.14_76/0.45)]"
            style={{ left: `${10 + i * 7}%`, top: `${20 + (i % 5) * 14}%` }}
            animate={{ y: [0, -16, 0], opacity: [0.2, 0.7, 0.2] }}
            transition={{ duration: 4 + (i % 3), repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </div>

      <div className="mx-auto mb-12 max-w-7xl px-5 sm:px-8">
        <SectionTitle
          index="05 — Spotlight"
          eyebrow="Sponsor & Info Cards"
          title={
            <>
              Messages worth <span className="text-gold-gradient italic">keeping.</span>
            </>
          }
          subtitle="Exchange program, weekly prices, deals and product drops — each on its own material. Drag the arc or tap the arrows."
        />
      </div>

      {/* Arc carousel stage */}
      <div className="relative mx-auto flex h-[460px] w-full max-w-7xl items-center justify-center px-4 sm:h-[480px]">
        {/* Decorative gold arc strokes — echoes the card fan above */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 1200 480"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden
        >
          <defs>
            <linearGradient
              id="arc-gold-stroke"
              x1="0"
              y1="0"
              x2="1200"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="oklch(0.93 0.03 88)" stopOpacity="0" />
              <stop offset="18%" stopColor="oklch(0.78 0.13 84)" stopOpacity="0.55" />
              <stop offset="50%" stopColor="oklch(0.88 0.012 250)" stopOpacity="0.5" />
              <stop offset="82%" stopColor="oklch(0.78 0.13 84)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="oklch(0.93 0.03 88)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M70 330 C 320 150, 880 150, 1130 330"
            stroke="url(#arc-gold-stroke)"
            strokeWidth="1.5"
            opacity="0.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M160 370 C 390 225, 810 225, 1040 370"
            stroke="url(#arc-gold-stroke)"
            strokeWidth="1"
            strokeDasharray="3 8"
            opacity="0.32"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {slots.map((slot, i) => {
          if (!slot) return null;
          const { card, texture, Icon, pos, offset } = slot;
          const isActive = offset === 0;
          return (
            <motion.button
              type="button"
              key={`${card.id}-${offset}`}
              onClick={() => !isActive && setCenter((center + offset + n) % n)}
              initial={false}
              animate={{
                x: pos.x,
                y: pos.y,
                scale: pos.scale,
                rotate: pos.rotate,
                opacity: pos.opacity,
                filter: `blur(${pos.blur}px)`,
                zIndex: pos.z,
              }}
              transition={{ type: "spring", damping: 26, stiffness: 200 }}
              className={`group absolute w-[78vw] max-w-[360px] origin-center overflow-hidden rounded-3xl border p-6 text-left transition-shadow duration-500 ${texture.border} ${texture.text} ${
                isActive ? "border-gold-hairline shadow-gold-deep" : "shadow-luxe"
              }`}
              style={{
                position: "absolute",
                background: texture.bg,
                textShadow: isActive ? "0 1px 3px rgba(0,0,0,0.4)" : undefined,
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{ background: texture.overlay }}
              />
              {/* darker scrim behind text for readability on active card */}
              {isActive && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(0,0,0,0.15), rgba(0,0,0,0.05))",
                  }}
                />
              )}
              {/* floating animation for active */}
              <div
                className={`relative transition-transform duration-500 group-hover:-translate-y-1 ${
                  isActive ? "animate-float" : ""
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${texture.border} bg-gradient-to-br from-gold/15 to-transparent backdrop-blur-sm ${texture.jewelText || texture.accent}`}
                    style={{
                      boxShadow: `inset 0 1px 0 0 oklch(0.97 0.01 78 / 0.16), 0 0 22px -6px color-mix(in oklab, ${texture.jewelVar} 45%, transparent)`,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`relative font-mono text-[0.55rem] uppercase tracking-[0.28em] ${texture.accent}`}
                  >
                    {card.type.replace("-", " ")}
                    <span
                      aria-hidden
                      className="absolute -bottom-1 left-0 right-0 h-px inlay-gold opacity-80"
                    />
                  </span>
                </div>
                {card.subtitle && (
                  <p className={`mb-1 font-mono text-[0.6rem] uppercase tracking-[0.2em] ${texture.accent}`}>
                    {card.subtitle}
                  </p>
                )}
                <h3 className="font-display text-xl font-medium leading-tight sm:text-2xl">
                  {card.title}
                </h3>
                <AnimatePresence>
                  {isActive && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 text-sm leading-relaxed opacity-95"
                    >
                      {card.body}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              {/* hover jewel glow — lifts on the content wrapper above, tinted to the card's gem */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  boxShadow: `0 0 0 1px color-mix(in oklab, ${texture.jewelVar} 38%, transparent), 0 24px 60px -18px color-mix(in oklab, ${texture.jewelVar} 48%, transparent)`,
                }}
              />
              {isActive && (
                <motion.div
                  layoutId="arc-spotlight"
                  className="pointer-events-none absolute inset-0 rounded-3xl"
                  style={{
                    boxShadow:
                      "0 0 0 1px oklch(0.92 0.03 88 / 0.6), 0 0 0 2px oklch(0.62 0.15 55 / 0.28), 0 1px 0 0 oklch(0.97 0.01 78 / 0.14) inset, 0 36px 80px -24px oklch(0.75 0.15 84 / 0.5), 0 10px 28px -10px oklch(0.62 0.16 55 / 0.4)",
                  }}
                />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* controls */}
      <div className="mx-auto mt-8 flex max-w-7xl items-center justify-center gap-4 px-5">
        <button
          onClick={() => go(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-card/70 text-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_8px_24px_-8px_oklch(0.78_0.15_70/0.5)]"
          aria-label="Previous"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-1.5">
          {cards.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setCenter(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === center
                  ? "w-7 bg-gold shadow-[0_0_12px_oklch(0.78_0.15_70/0.55)]"
                  : "w-2 bg-muted-foreground/30"
              }`}
              aria-label={`Go to card ${i + 1}`}
            />
          ))}
        </div>
        <button
          onClick={() => go(1)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-card/70 text-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_8px_24px_-8px_oklch(0.78_0.15_70/0.5)]"
          aria-label="Next"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* hint */}
      <div className="mt-6 text-center">
        <Eyebrow align="center">
          {String(center + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </Eyebrow>
      </div>
    </section>
  );
}
