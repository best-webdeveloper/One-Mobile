"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Download,
  Zap,
  ShieldCheck,
  WifiOff,
  Rocket,
  Check,
  Search,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { SectionTitle, Reveal } from "@/components/hey/primitives";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// The layout captures `beforeinstallprompt` globally (the "Install App"
// section is dynamically imported below the fold, so by the time it mounts
// the event may have already fired). We read the stashed event from
// window and subscribe to future captures via the listener queue the
// layout maintains.
type HeyBIPWindow = Window & {
  __heyBIPEvent: BIPEvent | null;
  __heyBIPListeners: ((e: BIPEvent) => void)[];
};

function asHeyBIPWindow(w: Window): HeyBIPWindow {
  return w as unknown as HeyBIPWindow;
}

function getStashedBIP(): BIPEvent | null {
  if (typeof window === "undefined") return null;
  return asHeyBIPWindow(window).__heyBIPEvent ?? null;
}

const PERKS = [
  { icon: Zap, label: "Fast" },
  { icon: ShieldCheck, label: "Secure" },
  { icon: WifiOff, label: "Works Offline" },
  { icon: Rocket, label: "Instant Launch" },
];

// Real catalog items shown inside the on-screen app mock.
const SCREEN_PRODUCTS = [
  {
    name: "iPhone 13 Pro",
    price: "72,000",
    img: "/uploads/products/iphone-13-pro.webp",
    alt: "iPhone 13 Pro",
  },
  {
    name: "Galaxy S24 Ultra",
    price: "115,000",
    img: "/uploads/products/sumsung-s24-ultra.webp",
    alt: "Samsung Galaxy S24 Ultra",
  },
  {
    name: "PS5",
    price: "85,000",
    img: "/uploads/products/ps5-console.webp",
    alt: "PlayStation 5 console",
  },
  {
    name: "iPhone 16",
    price: "120,000",
    img: "/uploads/products/iphone-16.webp",
    alt: "iPhone 16",
  },
];

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** iOS-style status-bar glyphs (signal, wifi, battery) drawn with plain divs. */
function StatusBarIcons() {
  return (
    <div className="flex items-center gap-[5px]" aria-hidden="true">
      {/* cellular signal */}
      <span className="flex items-end gap-[2px]">
        <span className="block h-[3px] w-[2px] rounded-[0.5px] bg-white/90" />
        <span className="block h-[4.5px] w-[2px] rounded-[0.5px] bg-white/90" />
        <span className="block h-[6px] w-[2px] rounded-[0.5px] bg-white/90" />
        <span className="block h-[7.5px] w-[2px] rounded-[0.5px] bg-white/90" />
      </span>
      {/* wifi arcs */}
      <span className="relative flex h-[10px] w-[11px] items-end justify-center">
        <span className="absolute bottom-[1px] h-[2.5px] w-[2.5px] rounded-full bg-white/90" />
        <span className="absolute bottom-[2px] h-[5px] w-[5px] rounded-full border-[1.1px] border-b-0 border-white/90" />
        <span className="absolute bottom-[2px] h-[8.5px] w-[8.5px] rounded-full border-[1.1px] border-b-0 border-white/90" />
      </span>
      {/* battery */}
      <span className="flex items-center">
        <span className="flex h-[9px] w-[16px] items-center rounded-[2.5px] border border-white/50 p-[1.3px]">
          <span className="block h-full w-[72%] rounded-[1px] bg-white/90" />
        </span>
        <span className="ml-[1.5px] h-[3.5px] w-[1.5px] rounded-r-[1px] bg-white/50" />
      </span>
    </div>
  );
}

/** The mini ONE Mobile app rendered on the phone screen. */
function PhoneScreen({
  installed,
  onInstall,
}: {
  installed: boolean;
  onInstall: () => void;
}) {
  return (
    <div className="relative flex h-full flex-col">
      {/* ambient app glow — gold core, rose-gold under-bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44"
        style={{
          background:
            "radial-gradient(90% 70% at 50% 0%, oklch(0.84 0.14 84 / 0.19), transparent 72%), radial-gradient(70% 42% at 50% 110%, oklch(0.76 0.11 8 / 0.07), transparent 70%)",
        }}
      />

      {/* status bar */}
      <div className="relative flex items-center justify-between px-6 pb-1 pt-3">
        <span className="font-mono text-[9px] font-semibold tracking-wide text-white/95">
          9:41
        </span>
        <StatusBarIcons />
      </div>

      {/* dynamic island */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[9px] z-20 flex h-[15px] w-[72px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2.5"
      >
        <span className="h-[6.5px] w-[6.5px] rounded-full bg-[oklch(0.15_0.02_55)] ring-1 ring-white/15" />
      </div>

      {/* app header */}
      <div className="relative flex items-center gap-1.5 border-b border-white/[0.06] px-3.5 pb-2 pt-1.5">
        <img
          src={BRAND.logo}
          alt="ONE Mobile logo"
          className="h-[18px] w-[18px] rounded-full border border-gold/40 object-contain p-[1.5px]"
        />
        <span className="text-[10px] font-semibold tracking-wide text-white">
          ONE Mobile
        </span>
        <span className="ml-auto rounded-full border border-gold/40 bg-gold/15 px-1.5 py-[2px] font-mono text-[6px] uppercase tracking-[0.12em] text-gold-bright">
          100% Trusted
        </span>
      </div>

      {/* search bar mock */}
      <div className="px-3.5 pb-1 pt-2.5">
        <div className="flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.045] px-2.5 py-[7px]">
          <Search className="h-[11px] w-[11px] text-white/40" strokeWidth={2.2} />
          <span className="text-[8px] text-white/40">
            Search iPhone, Galaxy, PS5…
          </span>
          <span
            aria-hidden="true"
            className="ml-auto h-3 w-3 rounded-[4px] border border-white/15"
          />
        </div>
      </div>

      {/* weekly price strip */}
      <div className="px-3.5 pb-2 pt-1">
        <div className="flex items-center gap-1.5 overflow-hidden rounded-lg border border-gold/30 bg-gradient-to-r from-gold/20 to-transparent px-2 py-[5px]">
          <span
            aria-hidden="true"
            className="h-1 w-1 shrink-0 rounded-full bg-gold"
          />
          <span className="truncate font-mono text-[6.5px] uppercase tracking-[0.14em] text-gold-bright">
            Weekly Price Update · New Deal Every Day
          </span>
        </div>
      </div>

      {/* product grid — rows stretch to fill the screen */}
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-1.5 px-3.5 pb-2">
        {SCREEN_PRODUCTS.map((p) => (
          <div
            key={p.name}
            className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.03]"
          >
            <div className="relative min-h-0 flex-1">
              <img
                src={p.img}
                alt={p.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 52%, oklch(0.10 0.01 55 / 0.6))",
                }}
              />
            </div>
            <div className="shrink-0 px-1.5 py-1">
              <p className="truncate text-[8px] font-medium leading-tight text-white/90">
                {p.name}
              </p>
              <p className="font-mono text-[7.5px] leading-tight text-gold-bright">
                {p.price} ETB
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* bottom install bar + home indicator */}
      <div className="mt-auto border-t border-white/[0.07] bg-black/45 px-3 pb-1.5 pt-2.5">
        <button
          type="button"
          onClick={onInstall}
          aria-label={
            installed
              ? "ONE Mobile app installed"
              : "Install the ONE Mobile app"
          }
          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[oklch(0.93_0.05_87/0.5)] bg-gradient-to-b from-[oklch(0.88_0.11_78)] to-[oklch(0.7_0.16_58)] py-[9px] text-[9.5px] font-semibold text-[oklch(0.15_0.02_55)] shadow-[0_2px_10px_-2px_oklch(0.7_0.16_58/0.6)] transition-transform active:scale-95"
        >
          <Download className="h-3 w-3" />
          {installed ? "Installed" : "Install App"}
          {installed && <Check className="h-2.5 w-2.5" />}
        </button>
        <div
          aria-hidden="true"
          className="mx-auto mt-1.5 h-[3px] w-14 rounded-full bg-white/25"
        />
      </div>
    </div>
  );
}

export function AppInstallSection() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ripple, setRipple] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  // ── 3D parallax rig ─────────────────────────────────────────────
  // Pointer position over the stage drives two springs; every layer
  // (phone, back card, glow) derives its own transform from them. When
  // no pointer is active (idle / touch released), a slow sine drift
  // keeps the device gently rotating on its own.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 55, damping: 16, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 55, damping: 16, mass: 0.6 });

  const rotateY = useTransform(sx, (v) => clamp(v * 14, -10, 10));
  const rotateX = useTransform(sy, (v) => clamp(-v * 10, -7, 7));
  const backX = useTransform(sx, (v) => v * -22);
  const backY = useTransform(sy, (v) => v * -16);
  const glowX = useTransform(sx, (v) => v * 36);
  const glowY = useTransform(sy, (v) => v * 26);

  const idleRef = useRef(true);
  const reducedRef = useRef(false);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    let raf = 0;
    const loop = (t: number) => {
      if (idleRef.current && !reducedRef.current) {
        mx.set(Math.sin(t / 2600) * 0.55);
        my.set(Math.sin(t / 3400 + 1.4) * 0.3);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mx, my]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    idleRef.current = false;
    mx.set(clamp(nx * 1.2, -0.62, 0.62));
    my.set(clamp(ny * 1.1, -0.55, 0.55));
  };
  const handlePointerIdle = () => {
    idleRef.current = true;
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
     
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // ── PWA install logic (unchanged) ───────────────────────────────
  useEffect(() => {
    const w = asHeyBIPWindow(window);
    // Pick up an event the layout already captured before this section
    // mounted. This is the key fix: previously the section added its own
    // `beforeinstallprompt` listener on mount, but if the event had
    // already fired (very likely for a below-the-fold, lazily-imported
    // section), the listener never caught it and the button did nothing.
    const stashed = getStashedBIP();
     
    if (stashed) setDeferred(stashed);

    // Subscribe to any future captures. The layout's inline script maintains
    // `__heyBIPListeners` and invokes them whenever a new event arrives.
    const onBIP = (e: BIPEvent) => setDeferred(e);
    w.__heyBIPListeners = w.__heyBIPListeners || [];
    w.__heyBIPListeners.push(onBIP);

    // Also listen directly as a belt-and-braces fallback — harmless if the
    // layout already handled it (the event would only arrive once).
    const onDirectBIP = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onDirectBIP as EventListener);

    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("hey:appinstalled", onInstalled);

    // Detect already-installed (standalone) display mode.
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }

    return () => {
      // Unsubscribe from the layout's listener queue.
      w.__heyBIPListeners = (w.__heyBIPListeners || []).filter(
        (fn) => fn !== onBIP,
      );
      window.removeEventListener("beforeinstallprompt", onDirectBIP as EventListener);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("hey:appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    setRipple(true);
    setTimeout(() => setRipple(false), 700);
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferred(null);
    } else {
      // Fallback: instructions toast-like alert for iOS Safari
      alert(
        "To install ONE Mobile on iOS: tap the Share icon, then 'Add to Home Screen'. On Android/Chrome: tap the ⋮ menu, then 'Install app'."
      );
    }
  };

  const floatAnim = reducedMotion ? { y: 0 } : { y: [0, -12, 0] };
  const floatTransition = {
    duration: 7.5,
    repeat: Infinity,
    ease: "easeInOut" as const,
  };

  return (
    <section className="relative overflow-hidden py-16 sm:py-24 lg:py-28" data-tone="app">
      {/* premium textured background — fabric + metallic + noise */}
      <div className="pointer-events-none absolute inset-0 surface-obsidian" />
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "repeating-linear-gradient(45deg, oklch(0.84 0.14 84 / 0.03) 0 1px, transparent 1px 3px), repeating-linear-gradient(-45deg, oklch(0.85 0.02 78 / 0.02) 0 1px, transparent 1px 3px)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 50%, oklch(0.84 0.14 84 / 0.09) 0%, transparent 70%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 grain" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left — copy + CTA */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/45 bg-gold/10 px-3 py-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse" />
              <span className="font-mono text-[0.6rem] uppercase tracking-widest text-gold-bright">
                Available as an App
              </span>
            </motion.div>

            <Reveal>
              <SectionTitle
                index="08 — Install"
                eyebrow="PWA · Free · Offline-Ready"
                title={
                  <>
                    Install{" "}
                    <span className="text-gold-gradient italic">
                      ONE Mobile.
                    </span>
                  </>
                }
                subtitle="The full website, wrapped as a native-feeling app. Faster launch, an offline product catalog, and every weekly price update — right on your home screen."
              />
            </Reveal>

            {/* Install button */}
            <Reveal delay={0.15}>
              <div className="mt-8 flex flex-col items-start gap-4">
                <motion.button
                  ref={btnRef}
                  type="button"
                  onClick={handleInstall}
                  aria-label={
                    installed
                      ? "ONE Mobile app is installed"
                      : "Install the ONE Mobile app on your device"
                  }
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  animate={reducedMotion ? { scale: 1 } : { scale: [1, 1.015, 1] }}
                  transition={
                    reducedMotion
                      ? { duration: 0.3 }
                      : { scale: { duration: 3, repeat: Infinity, ease: "easeInOut" } }
                  }
                  className="btn-gold group relative overflow-hidden rounded-full px-9 py-4 text-base font-semibold"
                >
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Download className="h-5 w-5" />
                    {installed ? "App Installed" : "Install App"}
                    {installed && <Check className="h-4 w-4" />}
                  </span>
                  {/* breathing glow */}
                  <span className="absolute inset-0 animate-shimmer" />
                  {/* ripple on click */}
                  <AnimatePresence>
                    {ripple && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0.7 }}
                        animate={{ scale: 4, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.7 }}
                        className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                      />
                    )}
                  </AnimatePresence>
                </motion.button>

                <p className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
                  Free · No app store required · Android &amp; iOS
                </p>

                {/* perks */}
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {PERKS.map((p) => (
                    <div
                      key={p.label}
                      className="flex items-center gap-2 text-xs text-muted-foreground"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-gold/30 bg-gold/10 backdrop-blur-sm shadow-[inset_0_1px_0_0_oklch(0.97_0.03_90/0.15)]">
                        <p.icon className="h-3 w-3 text-champagne drop-shadow-[0_0_5px_oklch(0.84_0.14_76/0.4)]" />
                      </span>
                      {p.label}
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          {/* Right — floating 3D device */}
          <div className="mx-auto w-full max-w-md">
            <div
              className="relative mx-auto w-[240px] select-none sm:w-[270px] lg:w-[300px]"
              style={{ perspective: 1500 }}
              onPointerMove={handlePointerMove}
              onPointerDown={handlePointerMove}
              onPointerLeave={handlePointerIdle}
              onPointerCancel={handlePointerIdle}
            >
              {/* entrance */}
              <motion.div
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* float */}
                <motion.div
                  animate={floatAnim}
                  transition={floatTransition}
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {/* tilt */}
                  <motion.div
                    style={{
                      rotateX,
                      rotateY,
                      transformStyle: "preserve-3d",
                      willChange: "transform",
                    }}
                    className="relative"
                  >
                    {/* ambient gold glow — deepest layer */}
                    <motion.div
                      aria-hidden="true"
                      className="absolute -inset-14 sm:-inset-20"
                      style={{ x: glowX, y: glowY, z: -130 }}
                      animate={
                        reducedMotion
                          ? { opacity: 0.7 }
                          : { opacity: [0.55, 0.9, 0.55] }
                      }
                      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <div
                        className="h-full w-full rounded-full"
                        style={{
                          background:
                            "radial-gradient(closest-side, oklch(0.84 0.14 84 / 0.3), oklch(0.84 0.14 84 / 0.09) 55%, transparent 75%)",
                        }}
                      />
                    </motion.div>

                    {/* orbit rings */}
                    <div
                      aria-hidden="true"
                      className="absolute -inset-6 rounded-full border border-gold/20 sm:-inset-10"
                      style={{ transform: "translateZ(-105px)" }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute -inset-12 rounded-full border border-gold/15 sm:-inset-18"
                      style={{ transform: "translateZ(-105px)" }}
                    />

                    {/* back-layer notification card — floats behind the device */}
                    <motion.div
                      aria-hidden="true"
                      className="absolute -right-5 top-14 sm:-right-9"
                      style={{ x: backX, y: backY, z: -70 }}
                    >
                      <motion.div
                        animate={
                          reducedMotion ? { y: 0 } : { y: [0, -9, 0] }
                        }
                        transition={{
                          duration: 6,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: 1.3,
                        }}
                        className="card-luxe border-gold-hairline w-36 rounded-2xl border border-transparent p-3 sm:w-40"
                      >
                        <div className="flex items-center gap-1.5">
                          <img
                            src={BRAND.logo}
                            alt=""
                            className="h-3.5 w-3.5 rounded-full object-contain"
                          />
                          <span className="text-[8px] font-medium text-foreground">
                            ONE Mobile
                          </span>
                          <span className="ml-auto font-mono text-[6.5px] text-muted-foreground">
                            now
                          </span>
                        </div>
                        <p className="mt-1.5 text-[9px] font-medium leading-tight text-foreground">
                          Weekly Price Update
                        </p>
                        <p className="mt-0.5 font-mono text-[8px] leading-tight text-gold-bright">
                          iPhone 13 mini · 45,000 ETB
                        </p>
                      </motion.div>
                    </motion.div>

                    {/* the device */}
                    <div
                      className="relative"
                      style={{ transformStyle: "preserve-3d" }}
                    >
                      {/* titanium side buttons */}
                      <div
                        aria-hidden="true"
                        className="absolute -left-[3px] top-[88px] h-7 w-[3px] rounded-l bg-gradient-to-b from-[#5a5a5e] to-[#2e2e31]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -left-[3px] top-[124px] h-12 w-[3px] rounded-l bg-gradient-to-b from-[#5a5a5e] to-[#2e2e31]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -right-[3px] top-[106px] h-16 w-[3px] rounded-r bg-gradient-to-b from-[#5a5a5e] to-[#2e2e31]"
                      />

                      {/* titanium frame */}
                      <div
                        className="relative aspect-[9/19] w-full rounded-[2.7rem] p-[3px]"
                        style={{
                          background:
                            "linear-gradient(155deg, #6a6a6e 0%, #2e2e33 18%, #16161a 48%, #2c2c30 72%, #565659 100%)",
                          boxShadow:
                            "inset 0 0 0 1px oklch(0.93 0.02 78 / 0.3), inset 0 1px 1px 0 oklch(0.91 0.08 340 / 0.45), inset 0 0 0 2px oklch(0 0 0 / 0.6), 0 34px 68px -24px oklch(0 0 0 / 0.85), 0 80px 140px -50px oklch(0 0 0 / 0.7)",
                        }}
                      >
                        {/* inner bezel */}
                        <div className="h-full w-full rounded-[2.5rem] bg-black p-[7px]">
                          {/* screen */}
                          <div className="relative h-full w-full overflow-hidden rounded-[2.05rem] bg-[oklch(0.10_0.008_55)]">
                            <PhoneScreen
                              installed={installed}
                              onInstall={handleInstall}
                            />

                            {/* static diagonal specular highlight */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 z-10"
                              style={{
                                background:
                                  "linear-gradient(125deg, oklch(1 0 0 / 0.10) 0%, oklch(1 0 0 / 0.03) 16%, transparent 30%, transparent 62%, oklch(1 0 0 / 0.045) 86%, oklch(1 0 0 / 0.08) 100%)",
                              }}
                            />
                            {/* sweeping sheen */}
                            {!reducedMotion && (
                              <motion.div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[45%]"
                                initial={{ x: "-130%" }}
                                animate={{ x: ["-130%", "280%"] }}
                                transition={{
                                  duration: 2.6,
                                  ease: "easeInOut",
                                  repeat: Infinity,
                                  repeatDelay: 6.5,
                                }}
                                style={{
                                  background:
                                    "linear-gradient(100deg, transparent 0%, oklch(1 0 0 / 0.06) 45%, oklch(1 0 0 / 0.12) 50%, oklch(1 0 0 / 0.06) 55%, transparent 100%)",
                                }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              </motion.div>

              {/* floor — layered shadows + warm gold light spill (gradient ellipses, no blur filters) */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1, delay: 0.5 }}
                className="relative -mt-2 flex flex-col items-center"
              >
                <motion.div
                  animate={
                    reducedMotion
                      ? { opacity: 0.6 }
                      : { opacity: [0.45, 0.8, 0.45] }
                  }
                  transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-10 h-14 w-[78%]"
                  style={{
                    background:
                      "radial-gradient(closest-side at 38% 50%, oklch(0.84 0.14 84 / 0.22), transparent 70%), radial-gradient(closest-side at 68% 60%, oklch(0.72 0.12 155 / 0.09), transparent 72%)",
                  }}
                />
                <motion.div
                  animate={
                    reducedMotion
                      ? { scale: 1, opacity: 0.9 }
                      : { scale: [1, 0.9, 1], opacity: [0.9, 0.55, 0.9] }
                  }
                  transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
                  className="h-6 w-[62%]"
                  style={{
                    background:
                      "radial-gradient(closest-side, oklch(0 0 0 / 0.8), oklch(0 0 0 / 0.35) 55%, transparent 78%)",
                  }}
                />
                <motion.div
                  animate={
                    reducedMotion
                      ? { scale: 1, opacity: 0.7 }
                      : { scale: [1, 0.94, 1], opacity: [0.7, 0.45, 0.7] }
                  }
                  transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
                  className="-mt-4 h-10 w-[92%]"
                  style={{
                    background:
                      "radial-gradient(closest-side, oklch(0 0 0 / 0.55), transparent 70%)",
                  }}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
