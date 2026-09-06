"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ShieldCheck,
  BadgeCheck,
  RefreshCw,
  Tag,
  Zap,
  MessageCircle,
  MapPin,
  Users,
  ChevronUp,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";

/* ── The ONE Promise — Trust Badges · Octagonal Matrix ──
   Eight real promises radiating from the "100% Trusted" seal.
   Desktop: irregular octagonal matrix with drawing spokes.
   Mobile: vertical swipe wheel with spring physics. */

type Benefit = {
  icon: LucideIcon;
  title: string;
  sub: string;
  angle: number; // degrees, 0 = top
  radius: number; // % of container
};

// Eight ONE Mobile promises positioned in an IRREGULAR octagonal structure
// (varying angles + radii so it does not look like a regular polygon)
//
// ORDER NOTE (mobile wheel): the array doubles as the mobile vertical
// wheel order. The MAIN promise — "100% Trusted", the seal promise — is
// deliberately placed in the MIDDLE of the list (index 4 of 8) so that
// when a visitor first scrolls into this section the wheel opens with
// the main promise centered: promises above it, promises below it.
// Desktop geometry is unaffected — each node carries its own angle +
// radius, so reordering only changes the wheel sequence.
const BENEFITS: Benefit[] = [
  { icon: RefreshCw, title: "Phone Exchange", sub: "Trade in · upgrade the same day", angle: 49, radius: 44 },
  { icon: Tag, title: "Weekly Prices", sub: "Published openly · no inquiry games", angle: 94, radius: 36 },
  { icon: Zap, title: "New Deal Every Day", sub: "Fresh offers, every single day", angle: 139, radius: 43 },
  { icon: BadgeCheck, title: "Real Devices", sub: "Inspected, genuine stock only", angle: 182, radius: 37.5 },
  { icon: ShieldCheck, title: "100% Trusted", sub: "The guarantee behind every device", angle: 0, radius: 37 },
  { icon: MessageCircle, title: "Fast Response", sub: "Phone & Instagram DM", angle: 226, radius: 42 },
  { icon: MapPin, title: "Prime Location", sub: "Alemnesh Plaza · Bole Medhanialem", angle: 271, radius: 36.5 },
  { icon: Users, title: "313K+ Community", sub: "Four platforms · one brand", angle: 318, radius: 44.5 },
];

// Wheel index of the main promise ("100% Trusted") — the wheel opens
// with this one centered: one promise above, one below, main in middle.
const MAIN_PROMISE_INDEX = 4;

/* Rotating jewel halos for the eight seal icons — emerald, garnet, rose at
   low alpha. Icon cores stay gold so the set reads as precious stamps
   sharing one metal, each with its own gem aura. */
const SEAL_JEWELS = ["emerald", "garnet", "rose"] as const;

function polarToCartesian(angleDeg: number, radius: number, cx = 50, cy = 50) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.sin(a), y: cy - radius * Math.cos(a) };
}

/* Watch-crown bezel ticks for the center medallion (48 marks, every 4th long) */
const TICKS = Array.from({ length: 48 }, (_, i) => {
  const a = (i * 7.5 * Math.PI) / 180;
  const long = i % 4 === 0;
  const r1 = long ? 41.5 : 43;
  return {
    x1: 50 + r1 * Math.sin(a),
    y1: 50 - r1 * Math.cos(a),
    x2: 50 + 46 * Math.sin(a),
    y2: 50 - 46 * Math.cos(a),
    long,
  };
});

/* Header entrance choreography */
const headerStagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const headerItem: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

export function TrustBadges() {
  return (
    <section className="relative overflow-hidden border-y border-border py-20 sm:py-28" data-tone="promise">
      {/* Deep obsidian surface with warm bronze ambience */}
      <div className="absolute inset-0 surface-obsidian opacity-95" />
      <div className="pointer-events-none absolute left-1/2 top-[-14rem] h-[30rem] w-[56rem] max-w-none -translate-x-1/2 rounded-full bg-bronze/[0.05] blur-[140px]" />
      <div className="pointer-events-none absolute inset-0 grain opacity-60" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <motion.header
          variants={headerStagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-15% 0px" }}
          className="mb-14 flex flex-col items-center gap-5 sm:mb-20"
        >
          <motion.div variants={headerItem} className="flex items-center gap-4">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-bronze/60 sm:w-14" />
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.45em] text-bronze">
              The ONE Promise · 8 Nodes
            </span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-bronze/60 sm:w-14" />
          </motion.div>
          <motion.h2
            variants={headerItem}
            className="text-balance text-center font-display text-[clamp(2.25rem,6vw,4rem)] font-light leading-[1.02] tracking-tight text-foreground"
          >
            An <em className="text-gold-gradient font-normal italic">octagonal</em> commitment.
          </motion.h2>
          <motion.p
            variants={headerItem}
            className="max-w-lg text-pretty text-center text-sm leading-relaxed text-muted-foreground sm:text-base"
          >
            Eight connected promises, all radiating from one center —{" "}
            <span className="font-medium text-foreground">100% Trusted</span>.
          </motion.p>
        </motion.header>

        {/* Desktop octagonal matrix — hidden below md */}
        <div className="hidden md:block">
          <DesktopMatrix />
        </div>

        {/* Mobile vertical swipe wheel — hidden on md+ */}
        <div className="md:hidden">
          <MobileWheel />
        </div>
      </div>
    </section>
  );
}

/* ── Center medallion — the 100% Trusted seal ── */
function CenterMedallion() {
  return (
    <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.05 }}
      >
        <motion.div
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative h-36 w-36 will-change-transform"
          role="img"
          aria-label="ONE Mobile center seal — 100% Trusted, eight nodes"
        >
          {/* Soft pulsing bronze halo */}
          <motion.div
            animate={{ opacity: [0.45, 0.85, 0.45], scale: [1, 1.12, 1] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -inset-[24%] rounded-full bg-bronze/[0.16] blur-2xl"
            aria-hidden="true"
          />
          {/* Rotating dashed outer ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 42, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 will-change-transform"
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <circle
                cx="50"
                cy="50"
                r="48.6"
                fill="none"
                stroke="oklch(0.78 0.15 84 / 0.45)"
                strokeWidth="0.55"
                strokeDasharray="1.6 2.8"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
          {/* Static watch-crown tick bezel */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            {TICKS.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.long ? "oklch(0.78 0.15 84 / 0.5)" : "oklch(0.78 0.15 84 / 0.22)"}
                strokeWidth={t.long ? 0.45 : 0.28}
                strokeLinecap="round"
              />
            ))}
          </svg>
          {/* Inner core */}
          <div className="absolute inset-[13%] flex flex-col items-center justify-center rounded-full border border-bronze/45 bg-gradient-to-b from-card via-card to-background shadow-bronze">
            <span className="text-ivory-gradient font-display text-[1.65rem] font-light leading-none">
              100%
            </span>
            <span className="mt-1.5 font-mono text-[0.52rem] tracking-[0.38em] text-bronze">
              TRUSTED
            </span>
            <span className="mt-2 h-px w-9 bg-gradient-to-r from-transparent via-bronze/50 to-transparent" />
            <span className="mt-2 font-mono text-[0.42rem] tracking-[0.32em] text-muted-foreground">
              8 NODES
            </span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function DesktopMatrix() {
  return (
    <motion.div
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
      className="relative mx-auto aspect-square w-full max-w-[720px] will-change-transform"
    >
      {/* Huge soft bronze aura behind the whole matrix */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[38rem] w-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-bronze/[0.08] blur-[130px]"
        aria-hidden="true"
      />

      {/* Faint concentric circles — drafting-table depth */}
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute left-[-6%] top-[-6%] h-[112%] w-[112%]"
      >
        {[26, 34.5, 43, 49.5].map((r) => (
          <circle
            key={r}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="oklch(0.78 0.15 84 / 0.055)"
            strokeWidth="0.14"
          />
        ))}
      </svg>

      {/* Frame + spokes layer */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
        {/* Outer irregular octagon — connects the 8 promises */}
        <motion.polygon
          points={BENEFITS.map((b) => {
            const p = polarToCartesian(b.angle, b.radius);
            return `${p.x},${p.y}`;
          }).join(" ")}
          fill="none"
          stroke="oklch(0.78 0.15 84 / 0.22)"
          strokeWidth="0.22"
          strokeDasharray="0.7 0.7"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, delay: 0.2 }}
        />

        {/* Inner concentric octagon — decorative echo of the seal */}
        <motion.polygon
          points={BENEFITS.map((b) => {
            const p = polarToCartesian(b.angle, 20);
            return `${p.x},${p.y}`;
          }).join(" ")}
          fill="none"
          stroke="oklch(0.78 0.15 84 / 0.1)"
          strokeWidth="0.15"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, delay: 0.35 }}
        />

        {/* Spokes — draw outward from the seal to each node */}
        {BENEFITS.map((b, i) => {
          const inner = polarToCartesian(b.angle, 11.5);
          const outer = polarToCartesian(b.angle, b.radius - 10);
          return (
            <motion.line
              key={`spoke-${i}`}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="oklch(0.78 0.15 84 / 0.3)"
              strokeWidth="0.2"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.3 + i * 0.07, ease: "easeOut" }}
            />
          );
        })}

        {/* Spoke endpoints — tiny bronze studs where each line meets its node */}
        {BENEFITS.map((b, i) => {
          const p = polarToCartesian(b.angle, b.radius - 10);
          return (
            <motion.circle
              key={`stud-${i}`}
              cx={p.x}
              cy={p.y}
              r="0.55"
              fill="oklch(0.78 0.15 84 / 0.7)"
              initial={{ opacity: 0, scale: 0 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.85 + i * 0.07, type: "spring", stiffness: 320, damping: 18 }}
            />
          );
        })}
      </svg>

      <CenterMedallion />

      {/* Benefit nodes — premium glass cards */}
      {BENEFITS.map((b, i) => {
        const pos = polarToCartesian(b.angle, b.radius);
        const Icon = b.icon;
        return (
          <div
            key={b.title}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.55, rotate: i % 2 === 0 ? -5 : 5 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true, margin: "-8% 0px" }}
              transition={{ type: "spring", stiffness: 240, damping: 20, delay: 0.75 + i * 0.07 }}
            >
              <div className="group flex w-[8.5rem] cursor-default flex-col items-center gap-2 rounded-2xl border border-gold/40 bg-card/60 p-3 text-center backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-gold/70 hover:bg-card/90 hover:shadow-gold-deep">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold transition-all duration-300 group-hover:rotate-[8deg] group-hover:border-gold group-hover:bg-gold group-hover:text-white"
                  style={{
                    boxShadow: `0 0 20px -5px color-mix(in oklab, var(--jewel-${SEAL_JEWELS[i % SEAL_JEWELS.length]}) 40%, transparent)`,
                  }}
                >
                  <Icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.75} />
                </div>
                <div className="space-y-[0.15rem]">
                  <div className="font-mono text-[0.45rem] tracking-[0.35em] text-gold/70">
                    0{i + 1}
                  </div>
                  <div className="font-display text-[0.8rem] font-medium leading-tight text-foreground">
                    {b.title}
                  </div>
                  <div className="text-[0.58rem] leading-snug text-muted-foreground">{b.sub}</div>
                </div>
              </div>
            </motion.div>
          </div>
        );
      })}

      {/* Corner mono labels */}
      <div className="pointer-events-none absolute left-2 top-2 font-mono text-[0.55rem] tracking-[0.25em] text-bronze/45">
        MATRIX · 08
      </div>
      <div className="pointer-events-none absolute right-2 top-2 font-mono text-[0.55rem] tracking-[0.25em] text-bronze/45">
        IRREGULAR · OCTAGONAL
      </div>
      <div className="pointer-events-none absolute bottom-2 left-2 font-mono text-[0.55rem] tracking-[0.25em] text-bronze/45">
        ONE · 100% TRUSTED
      </div>
      <div className="pointer-events-none absolute bottom-2 right-2 font-mono text-[0.55rem] tracking-[0.25em] text-bronze/45">
        BOLE · MEDHANIALEM
      </div>
    </motion.div>
  );
}

function MobileWheel() {
  // Open with the MAIN promise ("100% Trusted") centered in the wheel —
  // one promise above it, one below it, main one in the middle.
  const [active, setActive] = useState(MAIN_PROMISE_INDEX);
  const ROW = 96;
  const VIEW_H = 408;
  const centerOffset = VIEW_H / 2 - ROW / 2;

  return (
    <div>
      {/* Mini medallion + live node readout */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-7 flex flex-col items-center gap-4"
      >
        <div className="relative h-24 w-24" role="img" aria-label="ONE Mobile seal — 100% Trusted">
          <div
            className="absolute -inset-[18%] rounded-full bg-bronze/[0.14] blur-xl"
            aria-hidden="true"
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 38, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 will-change-transform"
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <circle
                cx="50"
                cy="50"
                r="48.6"
                fill="none"
                stroke="oklch(0.78 0.15 84 / 0.4)"
                strokeWidth="0.6"
                strokeDasharray="1.6 2.8"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
          <div className="absolute inset-[14%] flex flex-col items-center justify-center rounded-full border border-bronze/40 bg-gradient-to-b from-card to-background shadow-bronze">
            <span className="text-ivory-gradient font-display text-lg font-light leading-none">
              100%
            </span>
            <span className="mt-1 font-mono text-[0.42rem] tracking-[0.3em] text-bronze">
              TRUSTED
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3" aria-live="polite">
          <span className="h-px w-8 bg-gold/40" />
          <span className="font-mono text-[0.55rem] tracking-[0.3em] text-gold">
            NODE 0{active + 1} · 08
          </span>
          <span className="h-px w-8 bg-gold/40" />
        </div>
      </motion.div>

      {/* Vertical swipe wheel */}
      <div
        className="relative overflow-hidden"
        style={{ height: VIEW_H }}
        role="region"
        aria-label="The ONE Promise — swipeable wheel of eight promises"
      >
        {/* Soft bronze aura behind the wheel */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bronze/[0.07] blur-[90px]"
          aria-hidden="true"
        />
        {/* Top/bottom fade masks */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-background via-background/85 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-background via-background/85 to-transparent" />

        {/* Center indicator — hairlines + bronze diamond */}
        <div className="pointer-events-none absolute left-0 right-0 top-1/2 z-20 flex -translate-y-1/2 items-center gap-3 px-4">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/40" />
          <span className="h-1.5 w-1.5 rotate-45 bg-gold shadow-bronze" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/40" />
        </div>

        <motion.div
          animate={{ y: -active * ROW + centerOffset }}
          transition={{ type: "spring", stiffness: 300, damping: 32 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={0.12}
          dragDirectionLock
          onDragEnd={(_, info) => {
            if (info.offset.y < -40 && active < BENEFITS.length - 1) setActive(active + 1);
            else if (info.offset.y > 40 && active > 0) setActive(active - 1);
          }}
          className="cursor-grab active:cursor-grabbing"
        >
          {BENEFITS.map((b, i) => {
            const Icon = b.icon;
            const isActive = active === i;
            return (
              <div key={b.title} className="flex items-center justify-center px-2" style={{ height: ROW }}>
                <motion.div
                  animate={{ scale: isActive ? 1 : 0.84, opacity: isActive ? 1 : 0.38 }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="relative w-full max-w-sm"
                >
                  {/* Active gold gradient glow */}
                  <motion.div
                    animate={{ opacity: isActive ? 1 : 0 }}
                    transition={{ duration: 0.35 }}
                    className="pointer-events-none absolute -inset-1.5 rounded-[1.35rem] bg-gradient-to-br from-gold/25 via-gold/[0.07] to-transparent blur-md"
                    aria-hidden="true"
                  />
                  <div
                    className={`relative flex items-center gap-4 rounded-2xl border p-4 backdrop-blur-md transition-colors duration-300 ${
                      isActive
                        ? "border-gold/50 bg-card shadow-gold-deep"
                        : "border-gold/20 bg-card/40"
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${
                        isActive
                          ? "border-gold/50 bg-gradient-to-b from-gold-bright via-gold to-amber text-[oklch(0.14_0.02_55)] shadow-gold-deep"
                          : "border-gold/25 bg-gold/5 text-gold"
                      }`}
                      style={{
                        boxShadow: `0 0 20px -5px color-mix(in oklab, var(--jewel-${SEAL_JEWELS[i % SEAL_JEWELS.length]}) 40%, transparent)`,
                      }}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-baseline gap-2.5">
                        <span
                          className={`font-mono text-[0.5rem] tracking-[0.3em] transition-colors duration-300 ${
                            isActive ? "text-gold" : "text-gold/50"
                          }`}
                        >
                          0{i + 1}
                        </span>
                        <span className="truncate font-display text-[0.95rem] font-medium text-foreground">
                          {b.title}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[0.72rem] leading-snug text-muted-foreground">
                        {b.sub}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </motion.div>
      </div>

      {/* Progress dots — 44px touch targets */}
      <div className="mx-auto mt-6 flex w-full max-w-[17rem] items-center justify-center">
        {BENEFITS.map((b, i) => (
          <button
            key={b.title}
            onClick={() => setActive(i)}
            aria-label={`Show promise ${i + 1} of 8 — ${b.title}`}
            aria-current={active === i}
            className="flex h-11 min-w-8 flex-1 cursor-pointer items-center justify-center"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                active === i ? "w-7 bg-gold shadow-bronze" : "w-2 bg-gold/30"
              }`}
            />
          </button>
        ))}
      </div>

      {/* Swipe hint */}
      <div className="mt-2 flex items-center justify-center gap-2 text-muted-foreground">
        <ChevronUp className="h-3 w-3 text-gold/60" aria-hidden="true" />
        <span className="font-mono text-[0.52rem] tracking-[0.35em]">SWIPE TO ROTATE · 08 NODES</span>
        <ChevronDown className="h-3 w-3 text-gold/60" aria-hidden="true" />
      </div>
    </div>
  );
}
