"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Quote, Star, ChevronUp, ChevronDown } from "lucide-react";
import type { Faq, Testimonial } from "@/lib/types";

/* ── FAQ Labyrinth — Seven polygon chambers connected as a maze ── */

type ChamberShape = "hex" | "octagon" | "diamond" | "pentagon" | "circle" | "square" | "triangle";

function shapeClipPath(shape: ChamberShape): { clipPath?: string; borderRadius?: string } {
  switch (shape) {
    case "hex":
      return { clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)" };
    case "octagon":
      return { clipPath: "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)" };
    case "diamond":
      return { clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" };
    case "pentagon":
      return { clipPath: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)" };
    case "circle":
      return { borderRadius: "9999px" };
    case "square":
      return { borderRadius: "8px" };
    case "triangle":
      return { clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" };
  }
}

// Maze layout — chamber positions in % of container (viewBox 0 0 100 100)
const CHAMBER_POSITIONS: { x: number; y: number; shape: ChamberShape }[] = [
  { x: 18, y: 22, shape: "hex" },
  { x: 50, y: 18, shape: "octagon" },
  { x: 82, y: 22, shape: "diamond" },
  { x: 18, y: 60, shape: "pentagon" },
  { x: 50, y: 54, shape: "circle" },
  { x: 82, y: 60, shape: "square" },
  { x: 50, y: 84, shape: "triangle" },
];

// Maze connections — pairs of chamber indices
const CONNECTIONS: [number, number][] = [
  [0, 1],
  [1, 2],
  [0, 3],
  [2, 5],
  [3, 4],
  [4, 5],
  [4, 6],
  [5, 6],
];

// Glyph per chamber for the mobile belt
const NODE_GLYPHS = ["◈", "⬡", "◯", "◇", "◐", "◻", "△"];

const MAX_CHAMBERS = 7;

export function FaqSection({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState(0);
  const safeFaqs = faqs.length > 0 ? faqs.slice(0, MAX_CHAMBERS) : [];

  return (
    <section className="relative overflow-hidden py-16 sm:py-24 surface-concrete" data-tone="faq">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-[36rem] w-full max-w-4xl aura-gold animate-glow-breathe" />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section header — same structure, luxury finish */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="font-mono text-[0.6rem] tracking-[0.25em] text-muted-foreground/70">
            11 — Questions
          </span>
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/60" />
            <span className="eyebrow-luxe">ONE Mobile FAQ</span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/60" />
          </div>
          <h2 className="font-display text-[clamp(1.75rem,6vw,3.5rem)] font-light leading-[1.02] tracking-tight text-foreground text-balance">
            Good to <span className="text-gold-gradient italic">know.</span>
          </h2>
          <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            Quick answers before you walk into the Bole Medhanialem storefront.
          </p>
        </div>

        {safeFaqs.length === 0 ? null : (
          <>
            {/* Desktop premium layout — hidden below md */}
            <div className="hidden md:block mt-12">
              <DesktopFaqGrid faqs={safeFaqs} open={open} setOpen={setOpen} />
            </div>

            {/* Mobile question belt — hidden on md+ */}
            <div className="md:hidden mt-10">
              <MobileBelt faqs={safeFaqs} open={open} setOpen={setOpen} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ─── Desktop: premium two-column FAQ layout ────────────────────────
// Left: numbered question list (click to expand). Right: the active
// answer in a large, premium card with gold accents + ambient glow.
// Clean, readable, and looks great on laptops.
function DesktopFaqGrid({
  faqs,
  open,
  setOpen,
}: {
  faqs: Faq[];
  open: number;
  setOpen: (i: number) => void;
}) {
  const safeOpen = open >= 0 && open < faqs.length ? open : 0;
  const active = faqs[safeOpen];
  if (!active) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      {/* LEFT: question list */}
      <div className="flex flex-col gap-2">
        <div className="mb-2 flex items-center gap-2">
          <span className="eyebrow-luxe opacity-80">
            Select a question
          </span>
          <span className="divider-gold flex-1" />
        </div>
        {faqs.map((f, i) => {
          const isActive = i === safeOpen;
          return (
            <motion.button
              key={f.id}
              onClick={() => setOpen(isActive ? -1 : i)}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, duration: 0.4 }}
              style={
                isActive
                  ? {
                      /* Open chamber: amber left rail + engraved gold glow
                         (token-based color-mix so light mode adapts). */
                      boxShadow:
                        "inset 2px 0 0 0 var(--amber), inset 0 1px 0 0 color-mix(in oklab, var(--gold-bright) 20%, transparent), 0 0 0 1px color-mix(in oklab, var(--gold) 30%, transparent), 0 6px 18px -8px color-mix(in oklab, var(--amber) 42%, transparent), 0 18px 44px -18px color-mix(in oklab, var(--gold) 38%, transparent)",
                    }
                  : undefined
              }
              className={`group relative flex items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all ${
                isActive
                  ? "border-gold/65 bg-gold/[0.09]"
                  : "border-border bg-card/40 hover:border-gold/35 hover:bg-card/70"
              }`}
            >
              {/* Number badge */}
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold transition-colors ${
                  isActive
                    ? "border-gold-bright/60 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-[0_2px_10px_-2px_oklch(0.78_0.15_70/0.6)]"
                    : i % 2 === 1
                      ? "border-jewel-emerald/35 bg-jewel-emerald/[0.06] text-jewel-emerald"
                      : "border-gold/30 bg-gold/5 text-gold"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              {/* Question */}
              <span
                className={`flex-1 font-display text-base leading-tight transition-colors ${
                  isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                }`}
              >
                {f.question}
              </span>
              {/* Expand/collapse chevron */}
              <motion.span
                animate={{ rotate: isActive ? 180 : 0 }}
                transition={{ duration: 0.3 }}
                className={`shrink-0 ${isActive ? "text-gold-bright" : "text-muted-foreground"}`}
              >
                <ChevronDown className="h-4 w-4" />
              </motion.span>
            </motion.button>
          );
        })}
      </div>

      {/* RIGHT: active answer card */}
      <div className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={safeOpen}
            initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -16, filter: "blur(6px)" }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="card-luxe relative overflow-hidden rounded-3xl border-gold-hairline p-8"
          >
            {/* Ambient glow */}
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold/[0.14] blur-[80px]" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gold/[0.11] blur-[80px]" />

            {/* Header */}
            <div className="relative mb-5 flex items-center justify-between border-b border-gold/30 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/45 bg-gradient-to-br from-gold/20 to-amber/10 font-mono text-base font-bold text-gold-bright shadow-[inset_0_1px_0_0_oklch(0.97_0.03_90/0.25),0_0_14px_-4px_oklch(0.78_0.15_70/0.35)]">
                  {String(safeOpen + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-gold/75">
                    Question {safeOpen + 1} of {faqs.length}
                  </div>
                  <div className="font-mono text-[0.5rem] uppercase tracking-widest text-muted-foreground">
                    {active.category ?? "General"}
                  </div>
                </div>
              </div>
              <span className="font-mono text-[0.5rem] uppercase tracking-widest text-gold/60">
                ONE · FAQ
              </span>
            </div>

            {/* Question (large) */}
            <h4 className="relative font-display text-2xl leading-tight text-foreground sm:text-3xl">
              {active.question}
            </h4>

            {/* Divider */}
            <div className="relative my-5 flex items-center gap-3">
              <span className="divider-gold flex-1" />
              <span className="eyebrow-luxe opacity-80">
                Answer
              </span>
              <span className="divider-gold flex-1" />
            </div>

            {/* Answer (large, readable) */}
            <p className="relative text-pretty text-base leading-relaxed text-foreground/85 sm:text-lg">
              {active.answer}
            </p>

            {/* Footer hint */}
            <div className="relative mt-6 flex items-center gap-2 border-t border-border pt-4">
              <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_8px_oklch(0.84_0.14_76/0.8)]" />
              <span className="font-mono text-[0.5rem] uppercase tracking-widest text-muted-foreground">
                Tap another question on the left to switch
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function DesktopMaze({
  faqs,
  open,
  setOpen,
}: {
  faqs: Faq[];
  open: number;
  setOpen: (i: number) => void;
}) {
  const chambers = CHAMBER_POSITIONS.slice(0, faqs.length);

  return (
    <div>
      <div className="relative mx-auto aspect-[5/4] w-full max-w-[860px]">
        {/* SVG connection lines */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {CONNECTIONS.map(([a, b], i) => {
            const pa = chambers[a];
            const pb = chambers[b];
            if (!pa || !pb) return null;
            const isActive = open === a || open === b;
            return (
              <line
                key={`conn-${i}`}
                x1={pa.x}
                y1={pa.y}
                x2={pb.x}
                y2={pb.y}
                stroke={isActive ? "oklch(0.84 0.14 84 / 0.75)" : "oklch(0.84 0.14 84 / 0.2)"}
                strokeWidth={isActive ? 0.35 : 0.2}
                strokeDasharray={isActive ? "0" : "0.6 0.6"}
              />
            );
          })}
        </svg>

        {/* Chambers */}
        {chambers.map((c, i) => {
          const faq = faqs[i];
          const isOpen = open === i;
          const shape = shapeClipPath(c.shape);
          const isTop = c.y > 50;
          return (
            <button
              key={faq.id}
              onClick={() => setOpen(isOpen ? -1 : i)}
              className="absolute -translate-x-1/2 -translate-y-1/2 group"
              style={{ left: `${c.x}%`, top: `${c.y}%`, zIndex: isOpen ? 30 : 10 }}
            >
              <motion.div
                animate={{
                  width: isOpen ? 260 : 88,
                  height: isOpen ? 260 : 88,
                }}
                transition={{ type: "spring", stiffness: 240, damping: 26 }}
                className={`relative flex items-center justify-center border transition-colors ${
                  isOpen
                    ? "border-gold bg-gold/[0.12] shadow-gold-deep"
                    : "border-border bg-card/80 backdrop-blur group-hover:border-gold/40"
                }`}
                style={shape}
              >
                {/* Number badge */}
                <span
                  className={`absolute left-1/2 -translate-x-1/2 font-mono tracking-widest ${
                    isOpen ? "top-3 text-[0.55rem] text-gold-bright" : "top-1.5 text-[0.5rem] text-gold/70"
                  }`}
                >
                  0{i + 1}
                </span>

                {isOpen ? (
                  <div className="absolute inset-[18%] flex flex-col items-center justify-center gap-1.5 text-center">
                    <h4 className="font-display text-[0.7rem] leading-tight text-gold-bright">
                      {faq.question}
                    </h4>
                    <span className="h-px w-6 bg-gold/40" />
                    <p className="text-[0.62rem] leading-snug text-foreground/85">
                      {faq.answer}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 px-2 pt-2 text-center">
                    <span className="text-lg text-gold/60">{NODE_GLYPHS[i]}</span>
                    <div className="font-display text-[0.55rem] leading-tight text-muted-foreground line-clamp-2">
                      {faq.question}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Shape label outside chamber (when open) */}
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`absolute left-1/2 -translate-x-1/2 font-mono text-[0.5rem] uppercase tracking-widest text-gold whitespace-nowrap ${
                      isTop ? "top-full mt-1" : "bottom-full mb-1"
                    }`}
                  >
                    ◂ {c.shape} ▸
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>

      <div className="mt-6 text-center font-mono text-[0.55rem] tracking-widest text-muted-foreground">
        CLICK A CHAMBER · PATHWAY ACTIVATES · ANSWER REVEALS INSIDE
      </div>
    </div>
  );
}

function MobileBelt({
  faqs,
  open,
  setOpen,
}: {
  faqs: Faq[];
  open: number;
  setOpen: (i: number) => void;
}) {
  const safeOpen = open >= 0 && open < faqs.length ? open : 0;
  const faq = faqs[safeOpen];
  if (!faq) return null;

  return (
    <div>
      {/* Horizontal question belt — numbered geometric nodes */}
      <div className="overflow-x-auto no-scrollbar pb-3">
        <div className="flex gap-3 px-1">
          {faqs.map((f, i) => {
            const c = CHAMBER_POSITIONS[i] ?? CHAMBER_POSITIONS[0];
            const shape = shapeClipPath(c.shape);
            const isActive = i === safeOpen;
            return (
              <button
                key={f.id}
                onClick={() => setOpen(i)}
                className="shrink-0 flex flex-col items-center gap-2"
              >
                <motion.div
                  animate={{ scale: isActive ? 1.18 : 1 }}
                  className={`flex h-14 w-14 items-center justify-center border ${
                    isActive
                      ? "border-gold bg-gold/15 text-gold shadow-gold-deep"
                      : "border-border bg-card/70 text-muted-foreground"
                  }`}
                  style={shape}
                >
                  <span className="text-lg">{NODE_GLYPHS[i]}</span>
                </motion.div>
                <span
                  className={`font-mono text-[0.5rem] tracking-widest ${
                    isActive
                      ? "text-gold"
                      : i % 2 === 1
                        ? "text-jewel-emerald/80"
                        : "text-muted-foreground"
                  }`}
                >
                  0{i + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expanded answer panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={faq.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
          className="card-luxe mt-6 rounded-2xl border-gold-hairline p-5"
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="eyebrow-luxe">
              0{safeOpen + 1} · {CHAMBER_POSITIONS[safeOpen]?.shape.toUpperCase()}
            </span>
            <span className="divider-gold flex-1" />
            <span className="font-mono text-[0.5rem] tracking-widest text-muted-foreground">
              CHAMBER
            </span>
          </div>
          <h4 className="font-display text-base text-foreground mb-2">{faq.question}</h4>
          <p className="text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 text-center font-mono text-[0.5rem] tracking-widest text-muted-foreground">
        ← SWIPE NODES · TAP TO REVEAL →
      </div>
    </div>
  );
}

/* ── Testimonials — Constellation geometry ──
   Each customer = a star node. The active customer sits at the center; the
   others orbit around the hub on a perfect circle. Thin dashed lines
   connect every orbiting node back to the center. Clicking an orbit node
   rotates it into the hub. */

const CONTAINER = 640;
const ORBIT_R = 232;
const NODE_SIZE = 56;
const CENTER_W = 288;
const CENTER_H = 248;

function nodeAngle(i: number, total: number) {
  // Evenly spaced angles, starting from the top (−π/2).
  return (i / total) * Math.PI * 2 - Math.PI / 2;
}

function ConstellationDesktop({
  items,
  active,
  onSelect,
}: {
  items: Testimonial[];
  active: number;
  onSelect: (i: number) => void;
}) {
  const activeItem = items[active];
  // Build the orbit list — every non-active testimonial, in original order.
  const others = items
    .map((t, i) => ({ t, originalIndex: i }))
    .filter(({ originalIndex }) => originalIndex !== active);

  return (
    <div
      className="relative mx-auto"
      style={{ width: CONTAINER, height: CONTAINER }}
    >
      {/* SVG backdrop: rings, ticks, and dashed connecting lines */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`${-CONTAINER / 2} ${-CONTAINER / 2} ${CONTAINER} ${CONTAINER}`}
        fill="none"
        aria-hidden
      >
        {/* outer faint ring */}
        <circle cx="0" cy="0" r={CONTAINER / 2 - 14} stroke="oklch(0.84 0.14 84 / 0.14)" strokeWidth="1" />
        <circle cx="0" cy="0" r={CONTAINER / 2 - 32} stroke="oklch(0.84 0.14 84 / 0.1)" strokeWidth="0.6" />
        {/* orbit ring (dashed) */}
        <circle cx="0" cy="0" r={ORBIT_R} stroke="oklch(0.84 0.14 84 / 0.26)" strokeWidth="1" strokeDasharray="2 6" />
        {/* inner ring around hub */}
        <circle cx="0" cy="0" r="124" stroke="oklch(0.86 0.12 84 / 0.45)" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="108" stroke="oklch(0.84 0.14 84 / 0.24)" strokeWidth="0.6" />

        {/* tick marks around outer ring */}
        {Array.from({ length: 48 }).map((_, i) => {
          const a = (i / 48) * Math.PI * 2;
          const r1 = CONTAINER / 2 - 18;
          const isMajor = i % 4 === 0;
          const r2 = isMajor ? CONTAINER / 2 - 4 : CONTAINER / 2 - 12;
          return (
            <line
              key={i}
              x1={Math.cos(a) * r1}
              y1={Math.sin(a) * r1}
              x2={Math.cos(a) * r2}
              y2={Math.sin(a) * r2}
              stroke="oklch(0.84 0.14 84 / 0.34)"
              strokeWidth={isMajor ? 1.4 : 0.6}
            />
          );
        })}

        {/* Dashed connecting lines from hub to every orbit node */}
        {others.map(({ originalIndex }, i) => {
          const a = nodeAngle(i, others.length);
          const x = Math.cos(a) * ORBIT_R;
          const y = Math.sin(a) * ORBIT_R;
          return (
            <line
              key={originalIndex}
              x1={0}
              y1={0}
              x2={x}
              y2={y}
              stroke="oklch(0.84 0.14 84 / 0.34)"
              strokeWidth="1"
              strokeDasharray="1 4"
            />
          );
        })}

        {/* pulsing ring at the hub */}
        <circle cx="0" cy="0" r="78" stroke="oklch(0.86 0.12 84 / 0.5)" strokeWidth="1">
          <animate attributeName="r" values="78;98;78" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.45;0;0.45" dur="4s" repeatCount="indefinite" />
        </circle>

        {/* tiny coordinate crosshair at hub */}
        <line x1="-10" y1="0" x2="10" y2="0" stroke="oklch(0.93 0.02 78 / 0.7)" strokeWidth="0.8" />
        <line x1="0" y1="-10" x2="0" y2="10" stroke="oklch(0.93 0.02 78 / 0.7)" strokeWidth="0.8" />
      </svg>

      {/* Center hub — active testimonial */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`center-${activeItem.id}`}
          initial={{ opacity: 0, scale: 0.85, rotateX: 12 }}
          animate={{ opacity: 1, scale: 1, rotateX: 0 }}
          exit={{ opacity: 0, scale: 0.85, rotateX: -12 }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
          className="absolute z-20"
          style={{
            left: CONTAINER / 2 - CENTER_W / 2,
            top: CONTAINER / 2 - CENTER_H / 2,
            width: CENTER_W,
            height: CENTER_H,
          }}
        >
          <div className="card-luxe relative flex h-full w-full flex-col rounded-2xl border-gold-hairline p-5">
            {/* gold glow halo */}
            <div className="pointer-events-none absolute -inset-2 -z-10 rounded-3xl bg-gold/15 blur-xl" />

            {/* header: avatar + rating */}
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-gold-bright via-gold to-amber font-display text-lg text-[oklch(0.15_0.02_55)] shadow-gold-deep ring-2 ring-gold-bright/60">
                {activeItem.name.charAt(0)}
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex gap-0.5">
                  {Array.from({ length: activeItem.rating }).map((_, j) => (
                    <Star key={j} className="h-3 w-3 fill-gold text-gold-bright shadow-[0_0_6px_oklch(0.84_0.14_76/0.5)]" />
                  ))}
                </div>
                <span className="eyebrow-luxe opacity-80">
                  Voice {String(active + 1).padStart(2, "0")}
                </span>
              </div>
            </div>

            {/* quote */}
            <Quote className="absolute right-4 top-3 h-6 w-6 text-gold/45 drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.35)]" />
            <blockquote className="mt-3 flex-1 overflow-y-auto text-[0.78rem] leading-relaxed text-foreground/90 no-scrollbar text-pretty">
              <span className="font-display text-gold-gradient">“</span>
              {activeItem.quote}
              <span className="font-display text-gold-gradient">”</span>
            </blockquote>

            {/* footer: name + role */}
            <div className="mt-3 border-t border-border pt-3">
              <div className="font-display text-sm text-foreground">{activeItem.name}</div>
              {activeItem.role && (
                <div className="eyebrow-luxe mt-0.5 opacity-90">
                  {activeItem.role}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Orbiting nodes */}
      <AnimatePresence>
        {others.map(({ t, originalIndex }, i) => {
          const a = nodeAngle(i, others.length);
          const x = Math.cos(a) * ORBIT_R;
          const y = Math.sin(a) * ORBIT_R;
          return (
            <motion.button
              key={t.id}
              onClick={() => onSelect(originalIndex)}
              initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
              animate={{ opacity: 1, scale: 1, x, y }}
              exit={{ opacity: 0, scale: 0.3 }}
              transition={{ type: "spring", stiffness: 180, damping: 22 }}
              className="group absolute z-10 flex items-center justify-center rounded-full border border-gold/40 bg-card font-display text-xl text-gold transition-[border-color,background-color,color,box-shadow] duration-300 hover:border-gold hover:bg-gold hover:text-[oklch(0.15_0.02_55)] hover:shadow-[0_10px_30px_-10px_oklch(0.78_0.15_70/0.6)]"
              style={{
                left: CONTAINER / 2 - NODE_SIZE / 2,
                top: CONTAINER / 2 - NODE_SIZE / 2,
                width: NODE_SIZE,
                height: NODE_SIZE,
              }}
              aria-label={`Show testimonial from ${t.name}`}
            >
              {t.name.charAt(0)}
              {/* numbered marker */}
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-gold/50 bg-background font-mono text-[0.42rem] text-gold">
                {String(originalIndex + 1).padStart(2, "0")}
              </span>
              {/* name tooltip on hover */}
              <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-background/95 px-2 py-0.5 font-mono text-[0.5rem] uppercase tracking-wider text-foreground/80 opacity-0 transition-opacity group-hover:opacity-100">
                {t.name}
              </span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// ── Mobile: vertical orbital stack ──
// Active voice = centered card. Previous voice peeks above, next voice peeks
// below. Swipe (drag) vertically to rotate the constellation.

function MiniVoice({ t, label }: { t: Testimonial; label: string }) {
  return (
    <div className="card-luxe rounded-2xl p-3">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/15 font-display text-sm text-gold-bright ring-1 ring-gold/40 drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.3)]">
          {t.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs text-foreground/80">{t.name}</div>
          <div className="font-mono text-[0.45rem] uppercase tracking-widest text-gold/70">
            {label}
          </div>
        </div>
      </div>
    </div>
  );
}

function ConstellationMobile({
  items,
  active,
  onSelect,
}: {
  items: Testimonial[];
  active: number;
  onSelect: (i: number) => void;
}) {
  const total = items.length;
  const prevIdx = (active - 1 + total) % total;
  const nextIdx = (active + 1) % total;
  const activeItem = items[active];

  return (
    <motion.div
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.45}
      onDragEnd={(_, info) => {
        if (info.offset.y < -40) onSelect(nextIdx);
        else if (info.offset.y > 40) onSelect(prevIdx);
      }}
      className="relative mx-auto h-[460px] w-full max-w-sm cursor-grab active:cursor-grabbing"
    >
      {/* previous peek (top) */}
      <button
        onClick={() => onSelect(prevIdx)}
        className="absolute left-1/2 top-2 z-10 w-[78%] -translate-x-1/2 scale-90 opacity-40 transition-opacity hover:opacity-70"
        aria-label={`Previous voice: ${items[prevIdx].name}`}
      >
        <MiniVoice t={items[prevIdx]} label="Previous · Swipe ↑" />
      </button>

      {/* next peek (bottom) */}
      <button
        onClick={() => onSelect(nextIdx)}
        className="absolute bottom-2 left-1/2 z-10 w-[78%] -translate-x-1/2 scale-90 opacity-40 transition-opacity hover:opacity-70"
        aria-label={`Next voice: ${items[nextIdx].name}`}
      >
        <MiniVoice t={items[nextIdx]} label="Next · Swipe ↓" />
      </button>

      {/* active card (center) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeItem.id}
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 240, damping: 26 }}
          className="absolute left-1/2 top-1/2 z-20 w-[88%] -translate-x-1/2 -translate-y-1/2"
        >
          <div className="card-luxe relative rounded-2xl border-gold-hairline p-5">
            <div className="pointer-events-none absolute -inset-1 -z-10 rounded-3xl bg-gold/20 blur-xl" />
            {/* order badge */}
            <div className="absolute -top-3 left-5 flex h-7 items-center rounded-full border border-gold/50 bg-background px-2.5 font-mono text-[0.5rem] uppercase tracking-widest text-gold-bright shadow-[0_0_16px_-2px_oklch(0.84_0.14_76/0.5)]">
              Voice {String(active + 1).padStart(2, "0")}
            </div>
            {/* header */}
            <div className="mt-2 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-gold-bright via-gold to-amber font-display text-xl text-[oklch(0.15_0.02_55)] shadow-gold-deep ring-2 ring-gold-bright/60">
                {activeItem.name.charAt(0)}
              </div>
              <div className="flex gap-0.5">
                {Array.from({ length: activeItem.rating }).map((_, j) => (
                  <Star key={j} className="h-3.5 w-3.5 fill-gold text-gold-bright shadow-[0_0_6px_oklch(0.84_0.14_76/0.5)]" />
                ))}
              </div>
            </div>
            <Quote className="absolute right-4 top-4 h-7 w-7 text-gold/45 drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.35)]" />
            <blockquote className="mt-3 text-sm leading-relaxed text-foreground/90 text-pretty">
              <span className="font-display text-gold-gradient">“</span>
              {activeItem.quote}
              <span className="font-display text-gold-gradient">”</span>
            </blockquote>
            <figcaption className="mt-4 border-t border-border pt-3">
              <div className="font-display text-base text-foreground">{activeItem.name}</div>
              {activeItem.role && (
                <div className="eyebrow-luxe mt-0.5 opacity-90">
                  {activeItem.role}
                </div>
              )}
            </figcaption>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* drag hint */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center gap-0.5 text-gold/60">
        <ChevronUp className="h-3 w-3 animate-pulse" />
        <span className="font-mono text-[0.5rem] uppercase tracking-[0.25em]">Swipe</span>
        <ChevronDown className="h-3 w-3 animate-pulse" />
      </div>
    </motion.div>
  );
}

export function TestimonialsSection({ items }: { items: Testimonial[] }) {
  const [active, setActive] = useState(0);
  if (!items.length) return null;
  const safeActive = Math.min(active, items.length - 1);

  return (
    <section className="relative overflow-hidden border-y border-border py-16 sm:py-24 surface-rose grain" data-tone="testimonials">
      {/* Decorative oversized orbit backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
        <div className="h-[680px] w-[680px] rounded-full border border-gold/20 sm:h-[820px] sm:w-[820px]" />
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-10">
        <div className="h-[480px] w-[480px] rounded-full border border-gold/30 sm:h-[620px] sm:w-[620px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section header — same structure, luxury finish */}
        <div className="flex flex-col items-start gap-3">
          <span className="font-mono text-[0.6rem] tracking-[0.25em] text-muted-foreground/70">
            10 — Voices
          </span>
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/60" />
            <span className="eyebrow-luxe">Customer Experience</span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/60" />
          </div>
          <h2 className="font-display text-[clamp(1.75rem,6vw,3.5rem)] font-light leading-[1.02] tracking-tight text-foreground text-balance">
            Trusted by people <span className="text-gold-gradient italic">who know.</span>
          </h2>
          <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            Each voice holds a coordinate in our constellation. Tap a node to bring a new customer to the center.
          </p>
        </div>

        <div className="mt-10 sm:mt-12">
          {/* Desktop: orbital constellation */}
          <div className="hidden lg:block">
            <ConstellationDesktop
              items={items}
              active={safeActive}
              onSelect={setActive}
            />
          </div>
          {/* Mobile: vertical orbital stack */}
          <div className="lg:hidden">
            <ConstellationMobile
              items={items}
              active={safeActive}
              onSelect={setActive}
            />
          </div>
        </div>

        {/* Counter / dots indicator */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-gold/70">
            Voice
          </span>
          <div className="flex items-center gap-1.5">
            {items.map((t, i) => (
              <button
                key={t.id}
                onClick={() => setActive(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeActive
                    ? "w-8 bg-gradient-to-r from-gold-bright via-gold to-amber shadow-[0_0_10px_oklch(0.84_0.14_76/0.7)]"
                    : "w-1.5 bg-muted-foreground/30 hover:bg-gold/50"
                }`}
                aria-label={`Go to voice ${i + 1}: ${t.name}`}
              />
            ))}
          </div>
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-gold/70">
            {String(safeActive + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </section>
  );
}
