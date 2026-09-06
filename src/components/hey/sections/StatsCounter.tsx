"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, animate } from "framer-motion";
import { Instagram, Facebook, Youtube, Heart, Users, Layers, Flame } from "lucide-react";

/* TikTok brand mark — lucide doesn't ship one, so we draw it. */
function TikTok({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

type IconType = React.ComponentType<{ className?: string }>;

type Stat = {
  icon: IconType;
  value: number;
  suffix: string;
  prefix?: string;
  decimals?: number;
  label: string;
  sub: string;
  accent?: string;
};

const STATS: Stat[] = [
  {
    icon: TikTok,
    value: 255,
    suffix: "K",
    label: "TikTok Followers",
    sub: "Ethiopia's biggest phone-retail audience",
    accent: "var(--gold)",
  },
  {
    icon: Instagram,
    value: 58,
    suffix: "K",
    label: "Instagram Followers",
    sub: "Weekly prices, close-ups & Reels",
    accent: "var(--champagne)",
  },
  {
    icon: Heart,
    value: 1.6,
    suffix: "M",
    decimals: 1,
    label: "TikTok Likes",
    sub: "Total likes across all content",
    accent: "var(--amber)",
  },
  {
    icon: Users,
    value: 313,
    suffix: "K+",
    label: "Combined Audience",
    sub: "Across all four platforms",
    accent: "var(--gold-bright)",
  },
];

/* Gem cycle — each stat numeral wears its own precious accent, indexed by
   position (modulo) so the jewelry case adapts if stats are added/reordered.
   Gold anchors the set; jewel companions follow. One accent per card. */
const GEM_CYCLE = [
  { num: "text-gold-gradient", glow: "var(--gold)", halo: "bg-gold/20" },
  { num: "text-jewel-emerald", glow: "var(--jewel-emerald)", halo: "bg-jewel-emerald/20" },
  { num: "text-jewel-garnet", glow: "var(--jewel-garnet)", halo: "bg-jewel-garnet/20" },
  { num: "text-jewel-rose", glow: "var(--jewel-rose)", halo: "bg-jewel-rose/20" },
  { num: "text-jewel-teal", glow: "var(--jewel-teal)", halo: "bg-jewel-teal/10" },
  { num: "text-jewel-plum", glow: "var(--jewel-plum)", halo: "bg-jewel-plum/20" },
  { num: "text-amber", glow: "var(--amber)", halo: "bg-amber/20" },
  { num: "text-copper", glow: "var(--copper)", halo: "bg-copper/20" },
] as const;

const PLATFORMS = [
  { icon: TikTok, name: "TikTok", handle: "@onemobile77", stat: "255K", accent: "var(--gold)" },
  { icon: Instagram, name: "Instagram", handle: "@onemobileth", stat: "58K", accent: "var(--champagne)" },
  { icon: Facebook, name: "Facebook", handle: "/onemobilethio", stat: "Active", accent: "var(--copper)" },
  { icon: Youtube, name: "YouTube", handle: "@onemobileth", stat: "Growing", accent: "var(--amber)" },
];

function CountUp({ to, suffix, decimals = 0 }: { to: number; suffix: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    if (!inView) return;
    const controls = animate(mv, to, {
      duration: 2.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        setDisplay(
          new Intl.NumberFormat("en-US", {
            maximumFractionDigits: decimals,
            minimumFractionDigits: decimals,
          }).format(v)
        );
      },
    });
    return () => controls.stop();
  }, [inView, to, mv, decimals]);

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  );
}

export function StatsCounter() {
  const reducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-y border-border py-20 sm:py-28" data-tone="footprint">
      {/* premium layered background — amber ember + obsidian + grain */}
      <div className="absolute inset-0 surface-amber" />
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(70% 90% at 50% 0%, oklch(0.35 0.03 78 / 0.35), transparent 60%), radial-gradient(40% 50% at 85% 80%, oklch(0.3 0.05 322 / 0.25), transparent 70%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 grain" />

      {/* diagonal hairline accents */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-1/3 h-px w-full bg-gradient-to-r from-transparent via-gold/15 to-transparent" />
        <div className="absolute left-0 bottom-1/4 h-px w-full bg-gradient-to-r from-transparent via-gold/20 to-transparent" />
        {/* ambient gold radiance behind the number cluster */}
        <motion.div
          className="absolute left-1/2 top-[42%] h-[38rem] w-[54rem] max-w-none -translate-x-1/2 -translate-y-1/2 aura-gold"
          animate={
            reducedMotion
              ? { opacity: 0.7 }
              : { opacity: [0.5, 0.9, 0.5], scale: [1, 1.04, 1] }
          }
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mb-14 text-center"
        >
          <div className="mb-4 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/70" />
            <span className="eyebrow-luxe">
              The ONE Footprint
            </span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold/70" />
          </div>
          <h2 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Numbers that <span className="text-jewel-gradient italic">matter.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            One storefront in Bole Medhanialem — and a national digital audience
            that turns followers into in-store buyers, one Reel at a time.
          </p>
        </motion.div>

        {/* Main stat cards */}
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {STATS.map((s, i) => {
            const Icon = s.icon;
            const gem = GEM_CYCLE[i % GEM_CYCLE.length];
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ delay: i * 0.12, duration: 0.7 }}
                className="group relative overflow-hidden rounded-2xl border border-gold/25 bg-card/70 p-5 text-center backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-gold/55 hover:shadow-gold-deep sm:p-7"
              >
                {/* hover glow — tinted to the stat's gem */}
                <div className={`pointer-events-none absolute -top-16 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full ${gem.halo} opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100`} />
                {/* top inlay accent with center specular — gem-tinted */}
                <div
                  className="absolute inset-x-8 top-0 h-px rounded-full opacity-80"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${gem.glow} 35%, oklch(0.95 0.01 78 / 0.95) 50%, ${gem.glow} 65%, transparent)`,
                  }}
                />

                <div className="relative">
                  <div
                    className="mx-auto mb-5 flex items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-champagne shadow-[inset_0_1px_0_0_oklch(0.95_0.04_90/0.12)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
                    style={{ height: 52, width: 52 }}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div
                    className={`font-display text-4xl font-semibold tracking-tight ${gem.num} sm:text-5xl lg:text-[3.4rem]`}
                    style={{
                      filter: `drop-shadow(0 0 22px color-mix(in oklab, ${gem.glow} 30%, transparent))`,
                    }}
                  >
                    <CountUp to={s.value} suffix={s.suffix} decimals={s.decimals ?? 0} />
                  </div>
                  <div className="mt-3 font-display text-sm font-medium text-gold-bright sm:text-base">
                    {s.label}
                  </div>
                  <div className="mt-1.5 text-xs leading-snug text-muted-foreground">
                    {s.sub}
                  </div>
                </div>

                {/* bottom gold inlay hairline */}
                <div className="absolute inset-x-6 bottom-0 h-px inlay-gold" />
              </motion.div>
            );
          })}
        </div>

        {/* Platform strip — four coordinated channels */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          {PLATFORMS.map((p, i) => {
            const Icon = p.icon;
            return (
              <motion.a
                key={p.name}
                href={
                  ["https://tiktok.com/@onemobile77", "https://instagram.com/onemobileth", "https://facebook.com/onemobilethio", "https://youtube.com/@onemobileth"][i]
                }
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="group flex items-center gap-3 rounded-xl border border-gold/20 bg-card/50 px-4 py-3.5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-card/70 hover:shadow-[0_10px_30px_-12px_oklch(0.84_0.14_76/0.5)]"
                aria-label={`ONE Mobile on ${p.name}`}
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-gold/[0.08] text-champagne transition-colors duration-300 group-hover:text-gold-bright"
                  style={{ ["--tw-shadow-color" as string]: p.accent }}
                >
                  <Icon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-medium text-foreground">{p.name}</span>
                    <span
                      className="font-mono text-[0.65rem] font-bold tabular-nums tracking-wider"
                      style={{ color: p.accent }}
                    >
                      {p.stat}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[0.6rem] tracking-wide text-muted-foreground">
                    {p.handle}
                  </div>
                </div>
              </motion.a>
            );
          })}
        </motion.div>

        {/* understrip note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 1 }}
          className="mt-8 flex flex-col items-center gap-1.5 text-center"
        >
          <div className="flex items-center gap-2 rounded-full border border-gold/25 bg-card/60 px-4 py-2 font-mono text-[0.6rem] uppercase tracking-[0.3em] text-champagne shadow-[inset_0_1px_0_0_oklch(0.95_0.04_90/0.1)] backdrop-blur-sm">
            <Flame className="h-3 w-3 text-gold" />
            5.2M views on a single video
            <Flame className="h-3 w-3 text-gold" />
          </div>
          <div className="flex items-center gap-2 text-[0.65rem] text-muted-foreground">
            <Layers className="h-3 w-3 text-gold/70" />
            Publish · Persuade · Transact — a content-driven retail operation
          </div>
        </motion.div>
      </div>
    </section>
  );
}
