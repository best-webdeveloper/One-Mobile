"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  BadgePercent,
  Building2,
  Mic,
  Send,
  RefreshCw,
  Crown,
  Globe2,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import type { InfoCard } from "@/lib/types";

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

const layouts = [
  "feature",
  "mosaic",
  "split",
  "editorial",
  "folded",
] as const;
type Layout = (typeof layouts)[number];

function Icon({ name }: { name: string | null }) {
  const I = (name && ICONS[name]) || ShieldCheck;
  return <I className="h-5 w-5 drop-shadow-[0_0_7px_oklch(0.84_0.14_76/0.3)]" />;
}

export function PremiumInfoShowcase({ cards }: { cards: InfoCard[] }) {
  const [layout, setLayout] = useState<Layout>("feature");
  useEffect(() => {
    // client-only random layout on mount (avoids hydration mismatch)

    setLayout(layouts[Math.floor(Math.random() * layouts.length)]);
  }, []);

  if (cards.length < 3) return null;
  const pick = (i: number) => cards[i % cards.length];

  return (
    <section className="relative overflow-hidden py-16 sm:py-24" data-tone="premium">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-[34rem] w-full max-w-4xl aura-gold animate-glow-breathe" />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          {/* Section header — same structure, luxury finish */}
          <div className="flex flex-col items-start gap-3">
            <span className="font-mono text-[0.6rem] tracking-[0.25em] text-muted-foreground/70">
              09 — Editorial
            </span>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/60" />
              <span className="eyebrow-luxe">Premium Showcase</span>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/60" />
            </div>
            <h2 className="font-display text-[clamp(1.75rem,6vw,3.5rem)] font-light leading-[1.02] tracking-tight text-foreground text-balance">
              The ONE <span className="text-gold-gradient italic">briefing.</span>
            </h2>
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              Exchange steps, weekly prices, deals and product drops — laid out fresh on every visit.
            </p>
          </div>
          <div className="flex gap-1.5">
            {layouts.map((l) => (
              <button
                key={l}
                onClick={() => setLayout(l)}
                className={`rounded-full border px-3 py-1.5 font-mono text-[0.55rem] uppercase tracking-widest transition-[border-color,background-color,color,box-shadow] duration-300 ${
                  layout === l
                    ? "border-gold/60 bg-gold/15 text-gold-bright shadow-[0_0_22px_-6px_oklch(0.78_0.15_70/0.6)]"
                    : "border-gold/15 text-muted-foreground hover:border-gold/40 hover:text-champagne"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {layout === "feature" && <FeatureLayout cards={cards} pick={pick} />}
        {layout === "mosaic" && <MosaicLayout cards={cards} pick={pick} />}
        {layout === "split" && <SplitLayout cards={cards} pick={pick} />}
        {layout === "editorial" && <EditorialLayout cards={cards} pick={pick} />}
        {layout === "folded" && <FoldedLayout cards={cards} pick={pick} />}
      </div>
    </section>
  );
}

type Pick = (i: number) => InfoCard;

function CardShell({
  card,
  className = "",
  children,
  texture = "dark",
}: {
  card: InfoCard;
  className?: string;
  children?: React.ReactNode;
  texture?: "dark" | "bronze" | "ivory" | "marble";
}) {
  const textures = {
    dark: "card-luxe text-foreground hover:shadow-gold-deep",
    bronze:
      "border border-gold/30 bg-gradient-to-br from-[oklch(0.34_0.06_62)] to-[oklch(0.19_0.03_52)] text-white shadow-bronze hover:shadow-gold-deep",
    ivory:
      "border border-gold/30 bg-gradient-to-br from-[oklch(0.93_0.012_82)] to-[oklch(0.84_0.02_75)] text-[oklch(0.2_0.02_60)] shadow-luxe hover:shadow-[0_18px_44px_-14px_oklch(0.78_0.15_70/0.35)]",
    marble:
      "border border-gold/25 bg-gradient-to-br from-[oklch(0.88_0.012_80)] to-[oklch(0.76_0.018_72)] text-[oklch(0.2_0.02_60)] shadow-luxe hover:shadow-[0_18px_44px_-14px_oklch(0.78_0.15_70/0.35)]",
  };
  // light cards keep dark meta text (champagne would be illegible on ivory/marble)
  const metaClass =
    texture === "ivory" || texture === "marble"
      ? "font-mono text-[0.55rem] uppercase tracking-widest opacity-70"
      : "eyebrow-luxe opacity-90";
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`group relative overflow-hidden rounded-2xl p-5 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 ${textures[texture]} ${className}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/30 bg-gold/[0.07] text-gold">
          <Icon name={card.icon} />
        </div>
        {card.subtitle && (
          <span className={metaClass}>{card.subtitle}</span>
        )}
      </div>
      {children ?? (
        <>
          <h4 className="font-display text-lg leading-tight">{card.title}</h4>
          <p className="mt-2 text-sm leading-relaxed opacity-80">{card.body}</p>
        </>
      )}
    </motion.article>
  );
}

function FeatureLayout({ cards, pick }: { cards: InfoCard[]; pick: Pick }) {
  const main = cards[0];
  return (
    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="relative overflow-hidden rounded-3xl border-gold-hairline surface-obsidian grain p-8 shadow-gold-deep sm:p-10"
      >
        {/* engraved ghost numeral */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -top-8 select-none font-display text-[7.5rem] leading-none text-gold-gradient opacity-[0.14]"
        >
          01
        </span>
        {/* specular sweep */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-sheen-sweep bg-gradient-to-r from-transparent via-[oklch(0.95_0.04_90/0.13)] to-transparent" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 aura-gold" />
        <div className="relative">
          <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/20 to-amber/10 text-gold-bright shadow-[inset_0_1px_0_0_oklch(0.97_0.03_90/0.25)]"
            style={{
              boxShadow:
                "inset 0 1px 0 0 oklch(0.97 0.01 78 / 0.25), 0 0 26px -6px color-mix(in oklab, var(--jewel-garnet) 45%, transparent)",
            }}
          >
            <Icon name={main.icon} />
          </div>
          {main.subtitle && (
            <div className="eyebrow-luxe mb-2">{main.subtitle}</div>
          )}
          <h3 className="max-w-xl font-display text-3xl leading-tight text-foreground sm:text-4xl">
            {main.title}
          </h3>
          <p className="mt-4 max-w-lg text-pretty text-base leading-relaxed text-muted-foreground">
            {main.body}
          </p>
        </div>
      </motion.div>
      <div className="grid gap-4">
        <CardShell card={pick(1)} texture="bronze" />
        <CardShell card={pick(2)} />
      </div>
    </div>
  );
}

function MosaicLayout({ cards, pick }: { cards: InfoCard[]; pick: Pick }) {
  return (
    <div className="grid auto-rows-[minmax(140px,auto)] grid-cols-2 gap-3 sm:grid-cols-4">
      <CardShell card={pick(0)} className="col-span-2 row-span-2" texture="bronze">
        <h4 className="font-display text-2xl leading-tight">{pick(0).title}</h4>
        <p className="mt-2 text-sm opacity-80">{pick(0).body}</p>
      </CardShell>
      <CardShell card={pick(1)} />
      <CardShell card={pick(2)} texture="ivory" />
      <CardShell card={pick(3)} className="col-span-2" />
      <CardShell card={pick(4)} texture="marble" />
      <CardShell card={pick(5)} />
    </div>
  );
}

function SplitLayout({ cards, pick }: { cards: InfoCard[]; pick: Pick }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <CardShell card={pick(0)} texture="bronze" className="min-h-[260px]">
        <h4 className="font-display text-2xl leading-tight">{pick(0).title}</h4>
        <p className="mt-3 text-sm leading-relaxed opacity-80">{pick(0).body}</p>
      </CardShell>
      <div className="grid gap-4">
        <CardShell card={pick(1)} />
        <CardShell card={pick(2)} texture="ivory" />
        <CardShell card={pick(3)} />
      </div>
    </div>
  );
}

function EditorialLayout({ cards, pick }: { cards: InfoCard[]; pick: Pick }) {
  const main = pick(0);
  return (
    <div className="relative">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative overflow-hidden rounded-3xl border-gold-hairline surface-obsidian grain p-8 shadow-gold-deep sm:p-12"
      >
        {/* engraved ghost numeral */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -top-10 select-none font-display text-[8rem] leading-none text-gold-gradient opacity-[0.13]"
        >
          01
        </span>
        {/* specular sweep */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-sheen-sweep bg-gradient-to-r from-transparent via-[oklch(0.95_0.04_90/0.13)] to-transparent" />
        <div className="relative grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <div className="eyebrow-luxe mb-3">{main.subtitle ?? "Featured"}</div>
            <h3 className="font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
              {main.title}
            </h3>
            <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
              {main.body}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <CardShell key={i} card={pick(i)} texture={i % 2 ? "dark" : "marble"} className="p-4">
                <div className="mb-2 text-gold">
                  <Icon name={pick(i).icon} />
                </div>
                <h5 className="font-display text-base leading-tight">{pick(i).title}</h5>
                <p className="mt-1 text-xs leading-relaxed opacity-75 line-clamp-3">
                  {pick(i).body}
                </p>
              </CardShell>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function FoldedLayout({ cards, pick }: { cards: InfoCard[]; pick: Pick }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i, idx) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, rotateY: -12, y: 20 }}
          whileInView={{ opacity: 1, rotateY: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: idx * 0.08 }}
          className="group relative overflow-hidden rounded-2xl border border-gold/20 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_18px_44px_-14px_oklch(0.78_0.15_70/0.45)]"
          style={{
            background:
              idx % 2 === 0
                ? "linear-gradient(135deg, oklch(0.2 0.01 55), oklch(0.15 0.01 55))"
                : "linear-gradient(135deg, oklch(0.88 0 78), oklch(0.8 0.01 78))",
            color: idx % 2 === 0 ? "oklch(0.96 0 78)" : "oklch(0.18 0 78)",
          }}
        >
          {/* fold crease — gold specular */}
          <div
            className="pointer-events-none absolute inset-y-0 right-1/2 w-px"
            style={{ background: "oklch(0.84 0.14 84 / 0.22)" }}
          />
          <div className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/30 bg-gold/[0.07] text-gold">
                <Icon name={pick(i).icon} />
              </div>
              {pick(i).subtitle && (
                <span className="font-mono text-[0.55rem] uppercase tracking-widest opacity-70">
                  {pick(i).subtitle}
                </span>
              )}
            </div>
            <h4 className="font-display text-lg leading-tight">{pick(i).title}</h4>
            <p className="mt-2 text-sm leading-relaxed opacity-80">{pick(i).body}</p>
          </div>
          {/* corner fold */}
          <div
            className="absolute bottom-0 right-0 h-8 w-8"
            style={{
              background:
                idx % 2 === 0
                  ? "linear-gradient(135deg, transparent 50%, oklch(0.1 0.01 55) 50%)"
                  : "linear-gradient(135deg, transparent 50%, oklch(0.7 0.01 78) 50%)",
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
