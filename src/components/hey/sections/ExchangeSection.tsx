"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Tag,
  Phone,
  MapPin,
  ArrowLeftRight,
  ArrowRight,
  Instagram,
  CheckCircle2,
} from "lucide-react";
import { SectionTitle, Reveal } from "@/components/hey/primitives";
import { BRAND } from "@/lib/brand";

/* ── Exchange at ONE — the signature phone-exchange program ──
 *
 * Four steps, straight from the store's own playbook:
 *   1. Check the weekly price post (Facebook / Instagram)
 *   2. Call for an indicative valuation
 *   3. Visit Alemnesh Plaza — device inspected, deal finalized
 *   4. Pay the difference, walk out with the upgrade — same day
 */

type Step = {
  icon: typeof Tag;
  title: string;
  sub: string;
  meta: string;
};

const STEPS: Step[] = [
  {
    icon: Tag,
    title: "Check the weekly post",
    sub: "Fresh prices drop every week on Facebook & Instagram — know the market before you trade.",
    meta: "FB · IG · EVERY WEEK",
  },
  {
    icon: Phone,
    title: "Call for your valuation",
    sub: "Dial the store line and get an indicative value for your current device in minutes.",
    meta: BRAND.phone,
  },
  {
    icon: MapPin,
    title: "Visit Alemnesh Plaza",
    sub: "Bole Medhanialem. Your phone is inspected and the deal is finalized on the spot.",
    meta: "BOLE · MEDHANIALEM",
  },
  {
    icon: ArrowLeftRight,
    title: "Pay the difference",
    sub: "Trade-in credit applies — walk out with the newer device the very same day.",
    meta: "SAME DAY · IN & OUT",
  },
];

const AUTO_ADVANCE_MS = 5200;

export function ExchangeSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  // Auto-advance the stepper — pauses while hovered/focused, respects
  // reduced-motion (no auto-advance there; steps stay click-only).
  useEffect(() => {
    if (paused || reduced) return;
    clear();
    timer.current = setTimeout(() => {
      setActive((i) => (i + 1) % STEPS.length);
    }, AUTO_ADVANCE_MS);
    return clear;
  }, [active, paused, reduced]);

  const select = useCallback((i: number) => {
    setActive(i);
    setPaused(true);
    // Resume auto-advance after a longer dwell once the user interacts.
    window.setTimeout(() => setPaused(false), AUTO_ADVANCE_MS * 3);
  }, []);

  const step = STEPS[active];

  return (
    <section
      id="exchange" data-tone="exchange"
      className="relative overflow-hidden py-16 sm:py-24 surface-obsidian grain"
      aria-label="Phone exchange program"
    >
      {/* Ambient gold light */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/2 top-0 h-[28rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[22rem] w-[36rem] translate-x-1/3 translate-y-1/3 rounded-full bg-gold/[0.06] blur-[120px]" />
        {/* Faint concentric rings — echoes the promise medallion */}
        <div className="absolute left-1/2 top-1/2 aspect-square w-[52rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/[0.09]" />
        <div className="absolute left-1/2 top-1/2 aspect-square w-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/[0.07]" />
      </div>

      {/* Corner labels — editorial frame, matches the site's matrix sections */}
      <span
        className="pointer-events-none absolute left-4 top-4 hidden font-mono text-[0.6rem] tracking-[0.3em] text-muted-foreground/40 lg:block"
        aria-hidden
      >
        PROGRAM · 04 STEPS
      </span>
      <span
        className="pointer-events-none absolute right-4 top-4 hidden font-mono text-[0.6rem] tracking-[0.3em] text-muted-foreground/40 lg:block"
        aria-hidden
      >
        PHONE → PHONE
      </span>
      <span
        className="pointer-events-none absolute bottom-4 left-4 hidden font-mono text-[0.6rem] tracking-[0.3em] text-muted-foreground/40 lg:block"
        aria-hidden
      >
        ONE · 100% TRUSTED
      </span>
      <span
        className="pointer-events-none absolute bottom-4 right-4 hidden font-mono text-[0.6rem] tracking-[0.3em] text-muted-foreground/40 lg:block"
        aria-hidden
      >
        ALEMNESH PLAZA
      </span>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionTitle
            index="06 — Exchange"
            eyebrow="Signature Service"
            title={
              <>
                Trade up.{" "}
                <span className="text-gold-gradient italic">Same day.</span>
              </>
            }
            subtitle="ONE Mobile's signature phone-exchange program — bring your current device, leave with a newer one. No listings, no haggling with strangers, no waiting."
          />
        </Reveal>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* ── LEFT: interactive stepper ── */}
          <Reveal delay={0.1}>
            <div
              className="relative"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {/* Connecting rail — gold gradient with a glowing progress segment */}
              <div
                className="absolute bottom-6 left-[1.4rem] top-6 w-px"
                aria-hidden
                style={{
                  background:
                    "linear-gradient(to bottom, transparent, oklch(0.85 0.13 84 / 0.2) 18%, oklch(0.85 0.13 84 / 0.2) 82%, transparent)",
                }}
              >
                <motion.div
                  className="absolute left-0 w-px"
                  style={{
                    background:
                      "linear-gradient(to bottom, oklch(0.93 0.04 88), oklch(0.8 0.012 250) 45%, oklch(0.78 0.13 84))",
                    boxShadow:
                      "0 0 8px oklch(0.78 0.15 84 / 0.55), 0 0 22px oklch(0.72 0.12 55 / 0.35)",
                  }}
                  initial={{ height: "0%" }}
                  animate={{ height: `${((active + 1) / STEPS.length) * 100}%` }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>

              <ol className="flex flex-col gap-3">
                {STEPS.map((s, i) => {
                  const Icon = s.icon;
                  const isActive = i === active;
                  const isDone = i < active;
                  /* Emerald is the exchange section's jewel (money/value) —
                     odd steps carry its accent so the flow alternates
                     gold ↔ emerald as it advances. */
                  const emeraldStep = i % 2 === 1;
                  return (
                    <li key={s.title}>
                      <button
                        onClick={() => select(i)}
                        aria-current={isActive ? "step" : undefined}
                        className={`group relative flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-500 sm:items-center sm:p-5 ${
                          isActive
                            ? "card-luxe border-gold-hairline border-transparent"
                            : "border-gold/15 bg-card/30 backdrop-blur-sm hover:border-gold/40 hover:bg-card/50"
                        }`}
                      >
                        {/* warm radiance on the active step */}
                        {isActive && (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-0 rounded-2xl aura-gold"
                          />
                        )}
                        {/* Icon tile */}
                        <span
                          className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-500 ${
                            isActive
                              ? "border-gold-bright/50 text-[oklch(0.15_0.02_55)]"
                              : isDone
                                ? "border-jewel-emerald/30 bg-jewel-emerald/10 text-jewel-emerald"
                                : "border-border bg-background/60 text-muted-foreground group-hover:text-gold"
                          }`}
                          style={
                            isActive
                              ? {
                                  background:
                                    "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
                                  boxShadow:
                                    "0 2px 10px -2px oklch(0.7 0.15 84 / 0.6), inset 0 1px 0 0 oklch(0.98 0.01 78 / 0.5)",
                                }
                              : undefined
                          }
                        >
                          {isActive && (
                            <span
                              aria-hidden
                              className="animate-glow-breathe motion-reduce:animate-none absolute -inset-1.5 rounded-[0.95rem] border border-gold/45 shadow-[0_0_20px_-2px_oklch(0.78_0.15_70/0.55)]"
                            />
                          )}
                          {isDone && !isActive ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <Icon className="h-5 w-5" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-baseline gap-x-3">
                            <span
                              className={`font-mono text-[0.6rem] tracking-[0.25em] transition-colors duration-500 ${
                                isActive
                                  ? emeraldStep
                                    ? "text-jewel-emerald"
                                    : "text-champagne/90"
                                  : isDone
                                    ? "text-jewel-emerald/70"
                                    : "text-muted-foreground/60"
                              }`}
                            >
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span
                              className={`font-display text-base font-medium transition-colors sm:text-lg ${
                                isActive ? "text-foreground" : "text-foreground/80"
                              }`}
                            >
                              {s.title}
                            </span>
                          </span>
                          {/* Answer slides in for the active step only */}
                          <AnimatePresence initial={false}>
                            {isActive && (
                              <motion.span
                                key="sub"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                                className="block overflow-hidden"
                              >
                                <span className="block pt-1.5 text-sm leading-relaxed text-muted-foreground">
                                  {s.sub}
                                </span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>

                        {/* Live meta chip */}
                        <span
                          className={`hidden shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.14em] transition-colors duration-500 sm:block ${
                            isActive
                              ? emeraldStep
                                ? "border-gold/40 bg-jewel-emerald/10 text-jewel-emerald backdrop-blur-sm"
                                : "border-gold/40 bg-gold/10 text-champagne backdrop-blur-sm"
                              : "border-gold/20 text-muted-foreground/70 group-hover:border-gold/40 group-hover:text-champagne/80"
                          }`}
                        >
                          {s.meta}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              {/* Progress dots (mobile-friendly, 44px touch targets) */}
              <div className="mt-5 flex items-center justify-center gap-2 sm:hidden">
                {STEPS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => select(i)}
                    aria-label={`Step ${i + 1}`}
                    aria-current={i === active ? "true" : undefined}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                      i === active ? "text-gold" : "text-muted-foreground/50"
                    }`}
                  >
                    <span
                      className={`rounded-full transition-all duration-500 ${
                        i === active
                          ? "h-2.5 w-6 bg-gold shadow-[0_0_10px_oklch(0.78_0.15_70/0.5)]"
                          : "h-2 w-2 bg-border"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* ── RIGHT: swap visual + quote + CTA ── */}
          <Reveal delay={0.2}>
            <div className="flex flex-col gap-5">
              {/* The swap stage */}
              <div className="card-luxe border-gold-hairline relative overflow-hidden rounded-3xl border border-transparent p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-bright/60 to-transparent"
                  aria-hidden
                />
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-[0.6rem] tracking-[0.3em] text-muted-foreground/60">
                    THE SWAP
                  </span>
                  <span className="rounded-full border border-jewel-emerald/35 bg-jewel-emerald/10 px-2.5 py-0.5 font-mono text-[0.58rem] tracking-[0.18em] text-jewel-emerald">
                    REAL EXAMPLE
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
                  {/* Trade-in device */}
                  <div className="relative">
                    <motion.div
                      animate={
                        reduced
                          ? {}
                          : { y: [0, -6, 0] }
                      }
                      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                      className="overflow-hidden rounded-2xl border border-gold/25 bg-background/60"
                    >
                      { }
                      <img
                        src="/uploads/products/iphone-13-pro.webp"
                        alt="iPhone 13 Pro — example trade-in device"
                        className="aspect-[4/3] w-full object-cover opacity-90"
                        loading="lazy"
                      />
                    </motion.div>
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gold/35 bg-background/90 px-2.5 py-0.5 font-mono text-[0.56rem] tracking-[0.16em] text-champagne backdrop-blur-sm">
                      YOUR PHONE
                    </span>
                  </div>

                  {/* Flow — ONE medallion with animated arrows */}
                  <div className="relative flex flex-col items-center gap-1.5" aria-hidden>
                    <motion.svg
                      width="46"
                      height="16"
                      viewBox="0 0 46 16"
                      fill="none"
                      animate={reduced ? {} : { x: [0, 4, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <defs>
                        <linearGradient id="swap-arrow-top" x1="0" y1="0" x2="46" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="oklch(0.93 0.04 88)" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="oklch(0.74 0.13 84)" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M1 8h36m0 0l-6-6m6 6l-6 6"
                        stroke="url(#swap-arrow-top)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </motion.svg>
                    {/* ONE medallion */}
                    <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-gold/45 bg-gold/10 shadow-gold-deep">
                      <div
                        className="absolute inset-0 rounded-full border border-dashed border-champagne/40"
                        style={
                          reduced
                            ? undefined
                            : { animation: "spin 26s linear infinite" }
                        }
                      />
                      { }
                      <img
                        src={BRAND.logo}
                        alt=""
                        className="h-6 w-6 object-contain"
                      />
                    </div>
                    <motion.svg
                      width="46"
                      height="16"
                      viewBox="0 0 46 16"
                      fill="none"
                      animate={reduced ? {} : { x: [0, 4, 0] }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.9,
                      }}
                    >
                      <defs>
                        <linearGradient id="swap-arrow-bottom" x1="0" y1="0" x2="46" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="oklch(0.93 0.04 88)" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="oklch(0.74 0.13 84)" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M1 8h36m0 0l-6-6m6 6l-6 6"
                        stroke="url(#swap-arrow-bottom)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </motion.svg>
                  </div>

                  {/* Upgrade device */}
                  <div className="relative">
                    <motion.div
                      animate={reduced ? {} : { y: [0, -6, 0] }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.6,
                      }}
                      className="overflow-hidden rounded-2xl border border-gold/50 shadow-gold-deep"
                    >
                      { }
                      <img
                        src="/uploads/products/iphone-16.webp"
                        alt="iPhone 16 — example upgrade device"
                        className="aspect-[4/3] w-full object-cover"
                        loading="lazy"
                      />
                    </motion.div>
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gold-bright/50 bg-gradient-to-b from-gold-bright to-amber px-2.5 py-0.5 font-mono text-[0.56rem] tracking-[0.16em] text-[oklch(0.15_0.02_55)] shadow-[0_4px_14px_-4px_oklch(0.7_0.16_58/0.55)]">
                      YOUR UPGRADE
                    </span>
                  </div>
                </div>

                {/* Receipt line — engraved between gold dividers */}
                <div className="mt-6">
                  <div className="divider-gold" aria-hidden />
                  <div className="flex items-center justify-between gap-3 bg-background/40 px-4 py-3">
                    <span className="font-mono text-[0.6rem] tracking-[0.24em] text-champagne">
                      YOU PAY
                    </span>
                    <span className="flex items-center gap-2 font-display text-sm text-foreground sm:text-base">
                      <span className="italic text-champagne">the difference</span>
                      <ArrowRight className="h-3.5 w-3.5 text-gold" aria-hidden />
                      <span className="text-gold-gradient font-medium">that's it</span>
                    </span>
                  </div>
                  <div className="divider-gold" aria-hidden />
                </div>
              </div>

              {/* Quote from the Instagram Reel */}
              <figure className="card-luxe border-gold-hairline relative rounded-3xl border border-transparent p-5 sm:p-6">
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-5 top-4 select-none font-display text-[3.4rem] leading-[0.85] text-gold-gradient"
                >
                  “
                </span>
                <blockquote className="relative max-w-md pt-8 text-pretty font-display text-base font-light italic leading-relaxed text-foreground/90 sm:text-lg">
                  “It is possible to exchange phones for phones. Our phone
                  number is in the bio — call us.”
                </blockquote>
                <figcaption className="mt-3 font-mono text-[0.6rem] tracking-[0.25em] text-muted-foreground/70">
                  ONE MOBILE · INSTAGRAM REEL — ALEMNESH PLAZA
                </figcaption>
              </figure>

              {/* CTAs */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href={`tel:${BRAND.phone.replace(/\s/g, "")}`}
                  className="btn-gold group relative inline-flex flex-1 items-center justify-center gap-2.5 overflow-hidden rounded-full px-6 py-3.5 text-sm font-semibold"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[oklch(0.99_0.02_90/0.4)] to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  <Phone className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="flex flex-col items-start leading-tight">
                    <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] opacity-80">
                      Call for valuation
                    </span>
                    <span className="text-sm font-bold tracking-wide">
                      {BRAND.phone}
                    </span>
                  </span>
                </a>
                <a
                  href={BRAND.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-gold/45 px-6 py-3.5 text-sm font-medium text-gold transition-all duration-300 hover:border-gold/75 hover:bg-gold/10 hover:shadow-[0_10px_30px_-12px_oklch(0.78_0.15_70/0.55)]"
                >
                  <Instagram className="h-4 w-4" aria-hidden />
                  Weekly prices on Instagram
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
