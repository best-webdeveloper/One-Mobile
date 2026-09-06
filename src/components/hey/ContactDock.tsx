"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Contact,
  X,
  Phone,
  MapPin,
  Instagram,
  Music2,
  Facebook,
  Youtube,
  Send,
  MessageCircle,
  Mail,
  Globe,
  ExternalLink,
  Navigation,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { ContactLink } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────
 * ContactDock — the floating direct-contact card.
 *
 * The gold button is DRAGGABLE — grab it by hand (mouse or finger)
 * and park it anywhere on the screen. A tiny movement (< 6px)
 * counts as a tap and opens the card; anything larger is a drag,
 * and the chosen spot is remembered in localStorage across visits.
 * The card always opens next to wherever the button sits — above
 * it when the button is in the lower half of the screen, below it
 * otherwise — and everything stays clamped inside the viewport
 * (never hidden under the bottom navigation bar).
 *
 * Tapping the button opens a premium textured card listing every
 * direct way to reach ONE Mobile: phone lines, the store location,
 * social media, email. Every entry is a live link — tapping a tile
 * navigates to its destination (tel:, mailto:, https://… including
 * Google Maps).
 *
 * The list is served from /api/contact-links and managed in the admin
 * panel (ONE Console → Contact Links): the owner can add more and
 * more entries — the typography auto-scales down so everything
 * always fits, and the body scrolls past 9 entries.
 *
 * The card itself is skinned by the .contact-dock CSS system in
 * globals.css — a silk-textured jewel card with a colored gradient
 * crown bar, deliberately DIFFERENT in light mode (cream silk +
 * pastel jewel parade) and dark mode (obsidian + metal parade).
 * ────────────────────────────────────────────────────────────────── */

type DockLink = {
  id: string;
  label: string;
  detail: string;
  href: string;
  kind: string;
  accent: string;
};

/* ── Drag / placement constants ─────────────────────────────────── */
const POS_KEY = "contact-dock-pos"; // localStorage persistence key
const BTN = 48;                      // button size (h-12 w-12) in px
const MARGIN = 8;                    // min distance from screen edges
const NAV_CLEAR = 76;                // keep the button above the bottom nav
const DRAG_THRESHOLD = 6;            // px — less than this = tap, more = drag
const CARD_GAP = 14;                 // gap between button and opened card
const CARD_MAX_W = 384;              // max-w-sm equivalent

type Pos = { x: number; y: number };

/** Keep the button fully on-screen (top-left coordinates). */
function clampPos(x: number, y: number, vw: number, vh: number): Pos {
  const maxX = Math.max(MARGIN, vw - BTN - MARGIN);
  const maxY = Math.max(MARGIN, vh - BTN - NAV_CLEAR);
  return {
    x: Math.min(Math.max(x, MARGIN), maxX),
    y: Math.min(Math.max(y, MARGIN), maxY),
  };
}

/* Kind → icon. TikTok has no lucide glyph — Music2 is the stand-in. */
const KIND_ICONS: Record<string, LucideIcon> = {
  phone: Phone,
  place: MapPin,
  instagram: Instagram,
  tiktok: Music2,
  facebook: Facebook,
  youtube: Youtube,
  telegram: Send,
  whatsapp: MessageCircle,
  email: Mail,
  web: Globe,
};

/* Accent name → CSS custom property (theme-aware, defined in
 * globals.css on .contact-dock and .light .contact-dock). */
const ACCENT_VARS: Record<string, string> = {
  gold: "var(--cfx-gold)",
  emerald: "var(--cfx-emerald)",
  garnet: "var(--cfx-garnet)",
  rose: "var(--cfx-rose)",
  teal: "var(--cfx-teal)",
  plum: "var(--cfx-plum)",
  sapphire: "var(--cfx-sapphire)",
  amber: "var(--cfx-amber)",
};

/* Offline / API-failure fallback — the card always offers the
 * essential lines from the brand constants. */
const FALLBACK: DockLink[] = [
  { id: "fb-phone", label: "Call the shop", detail: BRAND.phone, href: "tel:+251919733358", kind: "phone", accent: "emerald" },
  { id: "fb-place", label: "Visit the store", detail: "Alemnesh Plaza · Bole Medhanialem", href: "https://www.google.com/maps/search/?api=1&query=Alemnesh+Plaza%2C+Bole+Medhanialem%2C+Addis+Ababa%2C+Ethiopia", kind: "place", accent: "garnet" },
  { id: "fb-ig", label: "Instagram", detail: BRAND.instagramHandle, href: BRAND.instagram, kind: "instagram", accent: "plum" },
  { id: "fb-mail", label: "Email", detail: BRAND.email, href: `mailto:${BRAND.email}`, kind: "email", accent: "gold" },
];

function accentVar(accent: string): string {
  return ACCENT_VARS[accent] ?? ACCENT_VARS.gold;
}

export function ContactDock() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DockLink[] | null>(null);
  const [hint, setHint] = useState(true);

  /* ── Drag state ──
   * pos = button top-left in px (null until mounted → uses the
   * default bottom-right classes so SSR markup stays stable). */
  const [pos, setPos] = useState<Pos | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const movedRef = useRef(false);
  /* Swallow the ghost click that browsers fire right after a drag —
   * but only briefly. Desktop fires a click ~instantly after
   * pointerup (must be suppressed); touch drags fire NO click at
   * all, so a lingering flag would eat the NEXT real tap. A short
   * time window suppresses the ghost without ever eating a genuine
   * later tap. */
  const suppressClickUntilRef = useRef(0);

  /* Restore the parked spot (localStorage) or default to the
   * classic bottom-right position; re-clamp on every resize so the
   * button can never end up off-screen after rotating a device. */
  useEffect(() => {
    const sync = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setVp({ w, h });
      setPos((p) => {
        if (p) return clampPos(p.x, p.y, w, h);
        try {
          const raw = localStorage.getItem(POS_KEY);
          if (raw) {
            const saved = JSON.parse(raw) as Pos;
            if (typeof saved?.x === "number" && typeof saved?.y === "number") {
              return clampPos(saved.x, saved.y, w, h);
            }
          }
        } catch {
          /* corrupted entry — fall through to default */
        }
        return clampPos(w - 24 - BTN, h - 96 - BTN, w, h); // bottom-24 right-6
      });
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  /* Load the contact entries once — the public route caches
   * server-side, so repeat opens are instant. */
  useEffect(() => {
    let alive = true;
    fetch("/api/contact-links")
      .then((r) => r.json())
      .then((json: { items?: ContactLink[] }) => {
        if (!alive) return;
        const list = (json.items ?? []).filter((l) => l && l.href);
        setItems(list.length > 0 ? list : FALLBACK);
      })
      .catch(() => {
        if (alive) setItems(FALLBACK);
      });
    return () => {
      alive = false;
    };
  }, []);

  /* Clear the ping hint once opened, and step aside the offers
   * ribbon at the top-right so the opened card never fights it. */
  useEffect(() => {
    if (open) setHint(false);
    const body = document.body.classList;
    body.toggle("contact-dock-open", open);
    return () => body.remove("contact-dock-open");
  }, [open]);

  /* ── Hand-drag handlers (mouse + touch + pen via Pointer Events) ── */

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return; // left button only
    if (!pos) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
    movedRef.current = false;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic events can't capture — drag still works */
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!movedRef.current) {
      if (Math.hypot(dx, dy) <= DRAG_THRESHOLD) return; // still could be a tap
      movedRef.current = true;
      setDragging(true);
      setOpen(false); // card closes while relocating
    }
    setPos(clampPos(d.origX + dx, d.origY + dy, vp.w || window.innerWidth, vp.h || window.innerHeight));
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>, fromCancel: boolean) => {
    const d = dragRef.current;
    const wasMoved = movedRef.current;
    dragRef.current = null;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* nothing captured */
    }
    if (wasMoved && d) {
      // Commit the final spot and remember it
      const final = clampPos(
        d.origX + (e.clientX - d.startX),
        d.origY + (e.clientY - d.startY),
        vp.w || window.innerWidth,
        vp.h || window.innerHeight
      );
      setPos(final);
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(final));
      } catch {
        /* storage unavailable — position still applies this session */
      }
      // The browser may fire a ghost click right after pointerup on
      // the same element — suppress it (briefly) so releasing a drag
      // never opens the card. On touch no click follows at all, and
      // the window simply expires before the next real tap.
      if (!fromCancel) suppressClickUntilRef.current = Date.now() + 350;
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => endDrag(e, false);
  const onPointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => endDrag(e, true);

  const onClickBtn = () => {
    if (Date.now() < suppressClickUntilRef.current) {
      return; // this click was just the tail of a drag
    }
    setOpen((o) => !o);
  };

  const links = items ?? null;

  /* ── Adaptive typography ──────────────────────────────────────────
   * The more entries the owner adds, the smaller the tile type —
   * everything keeps fitting without scrolling up to 9 entries,
   * then the body scrolls. */
  const scale = useMemo(() => {
    const n = links?.length ?? 5;
    return Math.max(0.62, 1 - Math.max(0, n - 4) * 0.045);
  }, [links]);

  const labelSize = (0.95 * scale).toFixed(3);
  const detailSize = (0.74 * scale).toFixed(3);
  const chipSize = Math.round(44 * Math.max(0.78, scale));
  const chipIcon = (18 * Math.max(0.8, scale)).toFixed(2);

  /* ── Card placement — anchored to wherever the button sits ────────
   * Above the button when it's in the lower half of the screen,
   * below it otherwise; horizontally centered on the button and
   * clamped inside the viewport. When the card is too tall to clear
   * the button vertically (button parked mid-screen), it parks
   * BESIDE the button instead on wide screens — the card only ever
   * covers the button on very narrow viewports, where its own close
   * button is the way out. */
  const cardPos = useMemo(() => {
    if (!pos || vp.w === 0) return null;
    const btnCx = pos.x + BTN / 2;
    const btnCy = pos.y + BTN / 2;
    const cardW = Math.min(vp.w - 2 * MARGIN, CARD_MAX_W);
    const cardMaxH = Math.min(vp.h * 0.68, 560);
    const above = btnCy > vp.h / 2;
    const vTop = above
      ? Math.max(MARGIN, pos.y - CARD_GAP - cardMaxH)
      : Math.max(MARGIN, Math.min(pos.y + BTN + CARD_GAP, vp.h - cardMaxH - MARGIN));
    const vLeft = Math.max(MARGIN, Math.min(btnCx - cardW / 2, vp.w - cardW - MARGIN));
    const coversBtnY = vTop < pos.y + BTN && vTop + cardMaxH > pos.y;
    const coversBtnX = vLeft < pos.x + BTN && vLeft + cardW > pos.x;
    if (coversBtnY && coversBtnX) {
      // Card can't clear the button vertically — park it beside instead
      const leftSide = pos.x - CARD_GAP - cardW;
      const rightSide = pos.x + BTN + CARD_GAP;
      let sideLeft: number | null = null;
      if (leftSide >= MARGIN) sideLeft = leftSide;
      else if (rightSide + cardW <= vp.w - MARGIN) sideLeft = rightSide;
      if (sideLeft !== null) {
        const sideTop = Math.max(MARGIN, Math.min(btnCy - cardMaxH / 2, vp.h - cardMaxH - MARGIN));
        return { top: sideTop, left: sideLeft, width: cardW };
      }
    }
    return { top: vTop, left: vLeft, width: cardW };
  }, [pos, vp]);

  return (
    <>
      {/* ── Floating gold button — draggable, parks anywhere ── */}
      <motion.button
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 2 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClickBtn}
        className={cn(
          "fixed z-30 flex h-12 w-12 cursor-grab touch-none select-none items-center justify-center rounded-full border border-gold-bright/60 text-[oklch(0.15_0.02_55)] transition-all duration-300 active:cursor-grabbing active:scale-95",
          dragging && "scale-105 ring-4 ring-gold-bright/70",
          !pos && "bottom-24 right-6" // pre-mount default; real position arrives via style
        )}
        style={{
          ...(pos ? { left: pos.x, top: pos.y } : {}),
          background:
            "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
          boxShadow:
            "0 0 0 1px oklch(0.93 0.02 78 / 0.3), 0 1px 0 0 oklch(0.98 0.01 78 / 0.6) inset, 0 -1px 0 0 oklch(0.5 0.12 340 / 0.5) inset, 0 8px 26px -6px oklch(0.7 0.15 84 / 0.55), 0 18px 44px -14px oklch(0.78 0.15 84 / 0.5)",
        }}
        aria-label={open ? "Close contact card" : "Open contact card — phones, location, social media. Drag to move."}
        aria-expanded={open}
        title="Tap for contacts · drag to move"
      >
        {/* Breathing gold halo */}
        <span
          aria-hidden
          className="animate-glow-breathe motion-reduce:animate-none absolute -inset-1.5 rounded-full border border-gold/50 shadow-[0_0_26px_3px_oklch(0.78_0.15_70/0.35)]"
        />
        <AnimatePresence mode="wait">
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <X className="h-5 w-5" />
            </motion.span>
          ) : (
            <motion.span
              key="open"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
            >
              <Contact className="h-5 w-5" />
            </motion.span>
          )}
        </AnimatePresence>
        {hint && !open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[oklch(0.62_0.22_25)] opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[oklch(0.62_0.22_25)]" />
          </span>
        )}
      </motion.button>

      {/* ── The contact card — opens beside the parked button ── */}
      <AnimatePresence>
        {open && cardPos && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            role="dialog"
            aria-label="ONE Mobile direct contact card"
            className="contact-dock grain fixed z-30 flex max-h-[min(68vh,560px)] flex-col overflow-hidden rounded-2xl backdrop-blur-md"
            style={{ top: cardPos.top, left: cardPos.left, width: cardPos.width }}
          >
            {/* header */}
            <div className="contact-dock-head relative flex items-center justify-between gap-3 px-4 pb-3 pt-4">
              <div className="flex items-center gap-2.5">
                <div className="contact-dock-seal flex h-9 w-9 items-center justify-center rounded-full">
                  <Contact className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-sm font-semibold text-foreground">
                    ONE Direct
                  </div>
                  <div className="contact-dock-eyebrow font-mono text-[0.55rem] font-semibold uppercase tracking-[0.22em]">
                    Phones · Location · Socials
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-gold/10 hover:text-gold-bright"
                aria-label="Close contact card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* opening hours chip */}
            <div className="flex items-center justify-center gap-1.5 px-4 pb-3">
              <span className="contact-dock-hours flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[0.52rem] font-semibold uppercase tracking-[0.18em]">
                <Clock className="h-2.5 w-2.5" aria-hidden />
                {BRAND.hours}
              </span>
            </div>

            <div aria-hidden className="divider-gold" />

            {/* body — live tiles */}
            <div className="scroll-luxe flex-1 overflow-y-auto p-3">
              {links === null ? (
                /* Loading shimmer */
                <div className="space-y-2" aria-label="Loading contacts">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="contact-dock-tile skeleton-pulse" style={{ height: 52 }} />
                  ))}
                </div>
              ) : (
                <ul className="space-y-2" style={{ fontSize: `${labelSize}rem` }}>
                  {links.map((l, i) => {
                    const Icon = KIND_ICONS[l.kind] ?? Globe;
                    const isExternal = l.href.startsWith("http");
                    return (
                      <motion.li
                        key={l.id}
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 + i * 0.045, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <a
                          href={l.href}
                          target={isExternal ? "_blank" : undefined}
                          rel={isExternal ? "noreferrer" : undefined}
                          className="contact-dock-tile group relative flex items-center gap-3 rounded-xl border p-2.5 transition-all duration-300 hover:-translate-y-0.5"
                          style={{
                            ["--cfx" as string]: accentVar(l.accent),
                            fontSize: `${labelSize}rem`,
                          }}
                        >
                          {/* jewel icon chip */}
                          <span
                            className="contact-dock-chip flex shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[6deg]"
                            style={{ width: chipSize, height: chipSize }}
                          >
                            <Icon className="shrink-0" style={{ width: `${chipIcon}px`, height: `${chipIcon}px` }} strokeWidth={1.9} aria-hidden />
                          </span>
                          {/* label + detail */}
                          <span className="min-w-0 flex-1">
                            <span className="contact-dock-label block truncate font-display font-semibold leading-tight" style={{ fontSize: `${labelSize}rem` }}>
                              {l.label}
                            </span>
                            <span className="contact-dock-detail block truncate leading-snug" style={{ fontSize: `${detailSize}rem` }}>
                              {l.detail}
                            </span>
                          </span>
                          {/* redirect arrow */}
                          <span className="contact-dock-arrow flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300 group-hover:translate-x-0.5">
                            {isExternal ? (
                              <ExternalLink className="h-3 w-3" strokeWidth={2.1} aria-hidden />
                            ) : (
                              <Navigation className="h-3 w-3" strokeWidth={2.1} aria-hidden />
                            )}
                          </span>
                        </a>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* footer */}
            <div className="contact-dock-foot flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
              <span className="font-mono text-[0.52rem] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                {links ? `${links.length} direct lines` : "Loading…"}
              </span>
              <span className="contact-dock-eyebrow font-mono text-[0.52rem] font-semibold uppercase tracking-[0.24em]">
                Tap to connect
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
