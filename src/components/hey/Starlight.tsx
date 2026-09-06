"use client";

import { useEffect, useRef } from "react";

/* ═══════════════════════════════════════════════════════════════════
 * STARLIGHT — a Rolls-Royce-inspired starlight headliner.
 *
 * One fixed, full-viewport <canvas> painted BEHIND the entire website:
 *   html base color  →  this canvas (z-index: -10)  →  body/sections
 * Sections render as translucent silk veils (the --surface-* tokens
 * carry alpha), so the ceiling glows through EVERY section while all
 * writing stays crisply in front — a star can never overlap a letter.
 *
 * The look — a real starlight headliner, not a cartoon galaxy:
 *   • Hundreds of TINY fiber-optic pinpricks, randomly scattered
 *   • Varied brightness — most dim, some medium, a few brighter
 *   • Warm-white / champagne glow only (never blue, never purple)
 *   • A handful of "hero" stars with a soft halo + subtle diffraction
 *     flare, like the brightest fibers in a real headliner
 *   • Gentle sinusoidal twinkle — ultra-smooth fading, no popping
 *   • Pointer / touch interaction: stars near the cursor softly
 *     brighten with a smooth quadratic falloff (and relax when idle)
 *
 * Engineering — lightweight by construction:
 *   • Single rAF loop drawing pre-rendered gradient sprites
 *     (drawImage only — no per-frame gradient allocation)
 *   • Star positions are FRACTIONS, so window resizes keep the field
 *     stable (no reshuffle flicker when the mobile bar collapses)
 *   • Deterministic mulberry32 PRNG — same field every mount
 *   • Pauses when the tab is hidden; honors prefers-reduced-motion
 *     (renders one static frame); caps devicePixelRatio at 2
 *   • Light theme renders deep-gold metallic glints on ivory
 * ═══════════════════════════════════════════════════════════════════ */

const TAU = Math.PI * 2;
const SEED = 0x5eed1ce7;

/* px² of viewport per star — 1440×900 → ~308 stars, 390×844 → ~78 */
const AREA_PER_STAR = 4200;
const MIN_STARS = 80;
const MAX_STARS = 380;

/* Pointer bloom radius (CSS px) and max brightness lift */
const POINTER_R = 170;

/** Warm-white / champagne core tints (dark mode). No blue, no purple. */
const DARK_CORES: [number, number, number][] = [
  [255, 248, 231], // warm white  (dominant)
  [255, 248, 231],
  [247, 233, 196], // champagne
  [240, 216, 160], // pale gold
  [245, 244, 240], // rare cool silver-white
];
/** Deep gold / bronze / umber glints (light mode — darker than ivory). */
const LIGHT_CORES: [number, number, number][] = [
  [122, 90, 32], // deep gold (dominant)
  [122, 90, 32],
  [146, 108, 48], // bronze
  [96, 74, 38], // umber
  [104, 100, 94], // graphite-silver (rare)
];

type Star = {
  fx: number; // x as fraction of viewport width  (0..1)
  fy: number; // y as fraction of viewport height (0..1)
  r: number; // core radius, CSS px
  a: number; // base alpha
  phase: number; // twinkle phase offset, rad
  speed: number; // twinkle angular speed, rad/s
  deep: boolean; // deeper "breathing" amplitude (fiber dimming)
  v: number; // core color variant index
  hero: boolean; // bright star with halo (+ optional flare)
  flare: boolean; // draw diffraction cross
};

type Sprites = {
  cores: HTMLCanvasElement[];
  glow: HTMLCanvasElement;
  flare: HTMLCanvasElement;
};

/** Mulberry32 — tiny deterministic seeded PRNG. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the star field — a stable fraction-space constellation. */
function buildField(seed: number, count: number): Star[] {
  const rand = mulberry32(seed);
  const stars: Star[] = [];
  let heroes = 0;
  for (let i = 0; i < count; i++) {
    const roll = rand();
    const hero = roll < 0.035;
    const mid = !hero && roll < 0.21;
    if (hero) heroes++;
    const r = hero
      ? 1.7 + rand() * 0.9
      : mid
        ? 1.05 + rand() * 0.6
        : 0.55 + rand() * 0.5;
    stars.push({
      fx: rand(),
      fy: rand(),
      r,
      a: hero
        ? 0.7 + rand() * 0.28
        : mid
          ? 0.32 + rand() * 0.36
          : 0.22 + rand() * 0.38,
      phase: rand() * TAU,
      speed: TAU / (3.5 + rand() * 9.5), // 3.5–13 s per twinkle cycle
      deep: rand() < 0.22,
      v: Math.floor(rand() * 5),
      hero,
      flare: hero && rand() < 0.45,
    });
  }
  /* Guarantee at least three hero stars even on small viewports. */
  if (heroes < 3) {
    const rand2 = mulberry32(seed ^ 0x9e3779b9);
    for (let k = heroes; k < 3 && stars.length > 0; k++) {
      const s = stars[Math.floor(rand2() * stars.length)];
      s.hero = true;
      s.r = 1.7 + rand2() * 0.9;
      s.a = 0.7 + rand2() * 0.28;
      s.flare = rand2() < 0.45;
    }
  }
  return stars;
}

/** Pre-render a radial "fiber-optic" core sprite. */
function makeCore(rgb: [number, number, number], light: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(12, 12, 0, 12, 12, 12);
  const [r, gg, b] = rgb;
  if (light) {
    /* Crisper dot — must read as a dark glint on ivory */
    grad.addColorStop(0, `rgba(${r},${gg},${b},1)`);
    grad.addColorStop(0.4, `rgba(${r},${gg},${b},0.95)`);
    grad.addColorStop(0.7, `rgba(${r},${gg},${b},0.3)`);
    grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  } else {
    /* Soft luminous fiber tip */
    grad.addColorStop(0, `rgba(${r},${gg},${b},1)`);
    grad.addColorStop(0.22, `rgba(${r},${gg},${b},0.9)`);
    grad.addColorStop(0.5, `rgba(${r},${gg},${b},0.32)`);
    grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 24, 24);
  return c;
}

/** Pre-render the soft champagne halo used by hero stars. */
function makeGlow(light: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  if (light) {
    grad.addColorStop(0, "rgba(120,90,40,0.16)");
    grad.addColorStop(0.5, "rgba(120,90,40,0.05)");
    grad.addColorStop(1, "rgba(120,90,40,0)");
  } else {
    grad.addColorStop(0, "rgba(240,220,170,0.5)");
    grad.addColorStop(0.4, "rgba(240,220,170,0.14)");
    grad.addColorStop(1, "rgba(240,220,170,0)");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return c;
}

/** Pre-render a subtle 4-point diffraction flare (cross), radially masked. */
function makeFlare(light: boolean): HTMLCanvasElement {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d")!;
  const col = light ? "120,90,40" : "255,246,220";
  const peak = light ? 0.4 : 0.55;
  /* Horizontal bar */
  const gh = g.createLinearGradient(0, 0, S, 0);
  gh.addColorStop(0, `rgba(${col},0)`);
  gh.addColorStop(0.5, `rgba(${col},${peak})`);
  gh.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gh;
  g.fillRect(0, S / 2 - 1, S, 2);
  /* Vertical bar */
  const gv = g.createLinearGradient(0, 0, 0, S);
  gv.addColorStop(0, `rgba(${col},0)`);
  gv.addColorStop(0.5, `rgba(${col},${peak})`);
  gv.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gv;
  g.fillRect(S / 2 - 1, 0, 2, S);
  /* Radial fade so the cross dissolves towards the tips */
  g.globalCompositeOperation = "destination-in";
  const gm = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gm.addColorStop(0, "rgba(0,0,0,1)");
  gm.addColorStop(0.35, "rgba(0,0,0,0.55)");
  gm.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gm;
  g.fillRect(0, 0, S, S);
  return c;
}

function buildSprites(light: boolean): Sprites {
  const cores = (light ? LIGHT_CORES : DARK_CORES).map((c) => makeCore(c, light));
  return { cores, glow: makeGlow(light), flare: makeFlare(light) };
}

export function Starlight() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isLight = document.documentElement.classList.contains("light");
    let sprites = buildSprites(isLight);

    let stars = buildField(SEED, MIN_STARS);
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    /* Pointer state — target position, smoothed position, and an
       influence intensity that fades in on move and relaxes on idle. */
    const ptr = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, on: 0, ton: 0 };
    let lastMove = -1e9;

    const targetCount = () =>
      Math.max(MIN_STARS, Math.min(MAX_STARS, Math.round((w * h) / AREA_PER_STAR)));

    const applySize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = targetCount();
      /* Rebuild only on a significant density change — keeps the
         constellation stable through mobile address-bar resizes. */
      if (Math.abs(want - stars.length) / Math.max(stars.length, 1) > 0.25) {
        stars = buildField(SEED, want);
      }
      if (reduced.matches) drawStatic();
    };

    /* ── Rendering ─────────────────────────────────────────────── */
    const drawField = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";

      /* Smooth the pointer and relax its influence when idle. */
      const idle = performance.now() - lastMove > 2500;
      ptr.ton = idle ? 0 : 1;
      ptr.on += (ptr.ton - ptr.on) * 0.05;
      ptr.x += (ptr.tx - ptr.x) * 0.12;
      ptr.y += (ptr.ty - ptr.y) * 0.12;
      const R = POINTER_R * (0.35 + 0.65 * ptr.on);
      const R2 = R * R;
      const glowAlpha = 0.16 * ptr.on;

      if (glowAlpha > 0.01) {
        /* A whisper of champagne light following the pointer — like a
           hand passing under a headliner. Barely there, purely warm. */
        ctx.globalAlpha = glowAlpha;
        const gs = R * 3.2;
        ctx.drawImage(sprites.glow, ptr.x - gs / 2, ptr.y - gs / 2, gs, gs);
      }

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        /* Gentle cosine twinkle — C∞-smooth, no popping. */
        const c = 0.5 - 0.5 * Math.cos(t * s.speed + s.phase);
        const tw = s.deep ? 0.18 + 0.82 * c : 0.55 + 0.45 * c;
        let alpha = s.a * tw;
        let scale = 1;

        if (ptr.on > 0.01) {
          const dx = s.fx * w - ptr.x;
          const dy = s.fy * h - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const f = 1 - Math.sqrt(d2) / R; // 1 at cursor → 0 at edge
            const boost = f * f * (s.hero ? 0.34 : 0.55) * ptr.on;
            alpha = Math.min(1, alpha + boost);
            scale = 1 + f * 0.45 * ptr.on;
          }
        }
        if (alpha <= 0.012) continue;

        const x = s.fx * w;
        const y = s.fy * h;

        if (s.hero) {
          const g = s.r * 10 * scale;
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(sprites.glow, x - g / 2, y - g / 2, g, g);
          if (s.flare) {
            const fl = s.r * 15 * scale;
            ctx.globalAlpha = alpha * 0.4;
            ctx.drawImage(sprites.flare, x - fl / 2, y - fl / 2, fl, fl);
          }
        }
        const d = s.r * 2 * scale;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprites.cores[s.v], x - d / 2, y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      drawField(now / 1000);
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = s.a * 0.8;
        const x = s.fx * w;
        const y = s.fy * h;
        if (s.hero) {
          const g = s.r * 10;
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(sprites.glow, x - g / 2, y - g / 2, g, g);
          if (s.flare) {
            const fl = s.r * 15;
            ctx.globalAlpha = alpha * 0.4;
            ctx.drawImage(sprites.flare, x - fl / 2, y - fl / 2, fl, fl);
          }
        }
        const d = s.r * 2;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprites.cores[s.v], x - d / 2, y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    /* ── Events ────────────────────────────────────────────────── */
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(applySize, 160);
    };

    const onPointerMove = (e: PointerEvent) => {
      ptr.tx = e.clientX;
      ptr.ty = e.clientY;
      lastMove = performance.now();
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      ptr.tx = t.clientX;
      ptr.ty = t.clientY;
      lastMove = performance.now();
    };

    const onVisibility = () => {
      if (reduced.matches) return;
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        raf = requestAnimationFrame(frame);
      }
    };

    const onReducedChange = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (reduced.matches) {
        drawStatic();
      } else {
        raf = requestAnimationFrame(frame);
      }
    };

    /* Theme switch — re-render sprites for the new mode. */
    const themeObserver = new MutationObserver(() => {
      const l = document.documentElement.classList.contains("light");
      if (l !== isLight) {
        isLight = l;
        sprites = buildSprites(isLight);
        if (reduced.matches) drawStatic();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onReducedChange);

    applySize();
    if (reduced.matches) {
      drawStatic();
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (resizeTimer) clearTimeout(resizeTimer);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onReducedChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="starlight-ceiling"
      aria-hidden="true"
    />
  );
}
