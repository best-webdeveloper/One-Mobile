"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone,
  Mail,
  Send,
  Instagram,
  Facebook,
  Globe,
  MapPin,
  Clock,
  Navigation,
  ExternalLink,
  Building2,
  Pencil,
  Lock,
  Check,
  Loader2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Branch } from "@/lib/types";
import { Reveal } from "@/components/hey/primitives";

// ─── Helpers ─────────────────────────────────────────────────

const splitList = (s: string | null | undefined) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const stripAt = (h: string) => h.replace(/^@+/, "");

const directionsUrl = (b: Branch) =>
  b.mapLat != null && b.mapLng != null
    ? `https://www.google.com/maps/search/?api=1&query=${b.mapLat},${b.mapLng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        b.address
      )}`;

const normalizeUrl = (u: string) =>
  /^https?:\/\//i.test(u) ? u : `https://${u}`;

const stripProtocol = (u: string) => u.replace(/^https?:\/\//i, "");

function kindMeta(kind: string) {
  switch (kind) {
    case "head-office":
      // ── Bronze / Amber architectural ── Lamir Building head office
      return {
        label: "Head Office",
        className: "bg-bronze/15 text-bronze border-bronze/40",
        theme: {
          // Deep bronze gradient + soft amber glow
          bg: "linear-gradient(135deg, oklch(0.22 0.01 78) 0%, oklch(0.16 0.03 322) 50%, oklch(0.13 0.02 322) 100%)",
          glow: "oklch(0.72 0.14 84 / 0.18)",
          ring: "border-bronze/40",
          panel: "bg-bronze/[0.06] border-bronze/30",
          panelSolid: "bg-bronze/12",
          text: "text-white",
          textDim: "text-white/70",
          accent: "text-bronze",
          accentSoft: "text-[oklch(0.82_0.08_75)]",
          // Subtle blueprint grid pattern
          texture:
            "linear-gradient(oklch(0.72 0.14 84 / 0.07) 1px, transparent 1px), linear-gradient(90deg, oklch(0.72 0.14 84 / 0.07) 1px, transparent 1px)",
          textureSize: "48px 48px",
          chipBg: "bg-bronze/15",
          chipText: "text-bronze",
          chipBorder: "border-bronze/40",
        },
      };
    case "storefront":
      // ── Emerald / Jade glass ── Hey Mobile Flagship storefront
      return {
        label: "Flagship Storefront",
        className: "bg-[oklch(0.7_0.15_150)]/15 text-[oklch(0.85_0.15_150)] border-[oklch(0.7_0.15_150)]/40",
        theme: {
          bg: "linear-gradient(135deg, oklch(0.18 0.04 150) 0%, oklch(0.15 0.03 180) 50%, oklch(0.13 0.01 88) 100%)",
          glow: "oklch(0.72 0.16 150 / 0.18)",
          ring: "border-[oklch(0.7_0.15_150)]/40",
          panel: "bg-[oklch(0.7_0.15_150)]/[0.06] border-[oklch(0.7_0.15_150)]/30",
          panelSolid: "bg-[oklch(0.7_0.15_150)]/12",
          text: "text-white",
          textDim: "text-white/70",
          accent: "text-[oklch(0.82_0.15_150)]",
          accentSoft: "text-[oklch(0.85_0.13_150)]",
          // Hexagonal mesh pattern
          texture:
            "radial-gradient(circle at 50% 0%, oklch(0.7 0.15 140 / 0.10), transparent 60%), radial-gradient(circle at 0% 100%, oklch(0.7 0.15 140 / 0.06), transparent 60%)",
          textureSize: "100% 100%",
          chipBg: "bg-[oklch(0.7_0.15_150)]/15",
          chipText: "text-[oklch(0.85_0.15_150)]",
          chipBorder: "border-[oklch(0.7_0.15_150)]/40",
        },
      };
    default:
      // ── Crimson / Sunset warm ── Overflow & Support Lines
      return {
        label: "Support Lines",
        className: "bg-stone/30 text-muted-foreground border-white/15",
        theme: {
          bg: "linear-gradient(135deg, oklch(0.22 0.05 322) 0%, oklch(0.18 0.04 15) 50%, oklch(0.13 0.02 10) 100%)",
          glow: "oklch(0.7 0.15 340 / 0.18)",
          ring: "border-[oklch(0.7_0.18_25)]/40",
          panel: "bg-[oklch(0.7_0.18_25)]/[0.06] border-[oklch(0.7_0.18_25)]/30",
          panelSolid: "bg-[oklch(0.7_0.18_25)]/12",
          text: "text-white",
          textDim: "text-white/70",
          accent: "text-[oklch(0.78_0.18_25)]",
          accentSoft: "text-[oklch(0.85_0.14_30)]",
          // Diagonal grain stripes
          texture:
            "repeating-linear-gradient(45deg, oklch(0.7 0.15 340 / 0.04) 0px, oklch(0.7 0.15 340 / 0.04) 1px, transparent 1px, transparent 8px)",
          textureSize: "auto",
          chipBg: "bg-[oklch(0.7_0.18_25)]/15",
          chipText: "text-[oklch(0.85_0.18_25)]",
          chipBorder: "border-[oklch(0.7_0.18_25)]/40",
        },
      };
  }
}

type BranchTheme = ReturnType<typeof kindMeta>["theme"];

function branchLabel(branch: Branch): { line1: string; line2: string } {
  if (branch.kind === "storefront") {
    return { line1: "ONE MOBILE", line2: "STOREFRONT" };
  }
  if (branch.kind === "head-office") {
    return { line1: "ONE MOBILE", line2: "HEAD OFFICE" };
  }
  if (branch.kind === "overflow") {
    return { line1: "ONE MOBILE", line2: "SUPPORT" };
  }
  const parts = branch.name.split("—").map((p) => p.trim());
  return { line1: parts[0] ?? "ONE MOBILE", line2: parts[1] ?? "" };
}

// ─── Branch tabs ─────────────────────────────────────────────

function BranchTabs({
  branches,
  selected,
  onSelect,
}: {
  branches: Branch[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 rounded-full border border-white/[0.06] glass-dark p-1.5 shadow-luxe">
      {branches.map((b, i) => {
        const active = i === selected;
        return (
          <button
            key={b.id}
            onClick={() => onSelect(i)}
            className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              active ? "text-white" : "text-muted-foreground hover:text-foreground"
            }`}
            aria-pressed={active}
          >
            {active && (
              <motion.span
                layoutId="branch-pill"
                className="absolute inset-0 rounded-full bg-[linear-gradient(180deg,oklch(0.88_0.11_78)_0%,oklch(0.78_0.15_68)_45%,oklch(0.68_0.16_55)_100%)] shadow-gold-deep"
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
              />
            )}
            <span
              className={`relative z-10 flex items-center gap-2 transition-colors ${
                active ? "text-[oklch(0.15_0.02_55)]" : "text-muted-foreground hover:text-champagne"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              {b.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Desktop: Flagship Coordinate System ─────────────────────
// Architectural site plan. Center node = HEY MOBILE FLAGSHIP.
// 8 contact methods arranged at clock positions around the hub,
// each connected by a thin dashed line. LOCATION is the largest.
// GET DIRECTIONS button sits on the LOCATION coordinate point.

const PLAN_VB = 920;
const PLAN_CENTER = PLAN_VB / 2;

type Coord = { x: number; y: number };

// Anchor points (in SVG units) for each contact node — at clock positions.
// LOCATION at 12 o'clock is intentionally positioned closer to the hub so
// its larger panel has room. Others sit at 1, 3, 5, 6, 7, 9, 11 o'clock.
function planAnchors(): Record<string, Coord> {
  const r = 320;
  return {
    LOCATION: { x: PLAN_CENTER, y: PLAN_CENTER - 348 }, // 12
    HOURS: { x: PLAN_CENTER + 290, y: PLAN_CENTER - 175 }, // ~2
    CALL: { x: PLAN_CENTER + 360, y: PLAN_CENTER }, // 3
    EMAIL: { x: PLAN_CENTER + 290, y: PLAN_CENTER + 175 }, // ~4
    TELEGRAM: { x: PLAN_CENTER, y: PLAN_CENTER + 348 }, // 6
    INSTAGRAM: { x: PLAN_CENTER - 290, y: PLAN_CENTER + 175 }, // ~8
    FACEBOOK: { x: PLAN_CENTER - 360, y: PLAN_CENTER }, // 9
    WEBSITE: { x: PLAN_CENTER - 290, y: PLAN_CENTER - 175 }, // ~10
  };
}

function SitePlanNode({
  coordLabel,
  label,
  icon: Icon,
  className = "",
  children,
}: {
  coordLabel: string;
  label: string;
  icon: LucideIcon;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`card-luxe relative flex flex-col overflow-hidden rounded-xl border-gold-hairline p-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-1 border-b border-gold/20 pb-1.5">
        <div className="flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 text-gold/80" />
          <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-gold-bright">
            {label}
          </span>
        </div>
        <span className="eyebrow-luxe">{coordLabel}</span>
      </div>
      <div className="mt-2 flex-1">{children}</div>
    </div>
  );
}

function SitePlanDesktop({ branch, theme }: { branch: Branch; theme: BranchTheme }) {
  const phones = splitList(branch.phones);
  const emails = splitList(branch.emails);
  const services = splitList(branch.services);
  const lat = branch.mapLat ?? 9.0085;
  const lng = branch.mapLng ?? 38.7641;
  const anchors = planAnchors();
  const lbl = branchLabel(branch);
  const badge = kindMeta(branch.kind);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[920px]">
      {/* SVG: blueprint grid + connecting lines */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${PLAN_VB} ${PLAN_VB}`}
        fill="none"
        aria-hidden
      >
        {/* minor grid (every 60 SVG units) */}
        {Array.from({ length: 16 }).map((_, i) => (
          <g key={`minor-${i}`}>
            <line
              x1={i * 60}
              y1="0"
              x2={i * 60}
              y2={PLAN_VB}
              stroke="oklch(0.84 0.14 84 / 0.06)"
              strokeWidth="0.4"
            />
            <line
              x1="0"
              y1={i * 60}
              x2={PLAN_VB}
              y2={i * 60}
              stroke="oklch(0.84 0.14 84 / 0.06)"
              strokeWidth="0.4"
            />
          </g>
        ))}
        {/* major grid (every 4 cells = 240 SVG units, offset to align with center) */}
        {[0, 240, 460, 680, 920].map((p, i) => (
          <g key={`major-${i}`}>
            <line
              x1={p}
              y1="0"
              x2={p}
              y2={PLAN_VB}
              stroke="oklch(0.84 0.14 84 / 0.14)"
              strokeWidth="0.8"
            />
            <line
              x1="0"
              y1={p}
              x2={PLAN_VB}
              y2={p}
              stroke="oklch(0.84 0.14 84 / 0.14)"
              strokeWidth="0.8"
            />
          </g>
        ))}

        {/* crosshair markers at major intersections */}
        {[
          [0, 0],
          [PLAN_CENTER, 0],
          [PLAN_VB, 0],
          [0, PLAN_CENTER],
          [PLAN_CENTER, PLAN_CENTER],
          [PLAN_VB, PLAN_CENTER],
          [0, PLAN_VB],
          [PLAN_CENTER, PLAN_VB],
          [PLAN_VB, PLAN_VB],
        ].map(([x, y], i) => (
          <g key={`cross-${i}`}>
            <line
              x1={x - 8}
              y1={y}
              x2={x + 8}
              y2={y}
              stroke="oklch(0.93 0.02 78 / 0.55)"
              strokeWidth="1"
            />
            <line
              x1={x}
              y1={y - 8}
              x2={x}
              y2={y + 8}
              stroke="oklch(0.93 0.02 78 / 0.55)"
              strokeWidth="1"
            />
          </g>
        ))}

        {/* coordinate labels (A1, B2, C3 etc.) at major grid corners */}
        {["A", "B", "C", "D"].map((col, c) =>
          ["1", "2", "3", "4"].map((row, r) => (
            <text
              key={`${col}${row}`}
              x={c * 240 + 8}
              y={r * 240 + 18}
              fill="oklch(0.84 0.14 84 / 0.6)"
              fontSize="10"
              fontFamily="monospace"
            >
              {col}
              {row}
            </text>
          ))
        )}

        {/* Connecting lines from center to each anchor */}
        {Object.entries(anchors).map(([key, pos]) => (
          <line
            key={key}
            x1={PLAN_CENTER}
            y1={PLAN_CENTER}
            x2={pos.x}
            y2={pos.y}
            stroke="oklch(0.84 0.14 84 / 0.36)"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
        ))}

        {/* soft gold halo + bright champagne dot at each anchor */}
        {Object.values(anchors).map((pos, i) => (
          <g key={`dot-${i}`}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r="8"
              fill="oklch(0.84 0.14 84 / 0.16)"
            />
            <circle
              cx={pos.x}
              cy={pos.y}
              r="3"
              fill="oklch(0.93 0.02 78 / 0.95)"
            />
          </g>
        ))}

        {/* center pulse ring */}
        <circle cx={PLAN_CENTER} cy={PLAN_CENTER} r="80" stroke="oklch(0.86 0.12 84 / 0.55)" strokeWidth="1">
          <animate attributeName="r" values="80;100;80" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.55;0;0.55" dur="4s" repeatCount="indefinite" />
        </circle>
      </svg>

      {/* Center hub — ONE MOBILE STOREFRONT */}
      <div
        className="absolute z-20 flex flex-col items-center justify-center rounded-full border border-gold/60 bg-card/95 text-center shadow-gold-deep backdrop-blur"
        style={{
          left: `${((PLAN_CENTER - 84) / PLAN_VB) * 100}%`,
          top: `${((PLAN_CENTER - 84) / PLAN_VB) * 100}%`,
          width: `${(168 / PLAN_VB) * 100}%`,
          height: `${(168 / PLAN_VB) * 100}%`,
        }}
      >
        <span className="font-mono text-[0.5rem] uppercase tracking-[0.3em] text-gold/85">
          Flagship Node · 00
        </span>
        <span className="mt-1 font-display text-sm leading-none text-foreground sm:text-base">
          {lbl.line1}
        </span>
        <span className="font-display text-sm leading-none italic text-gold-gradient sm:text-base">
          {lbl.line2}
        </span>
        <span className="mt-1.5 font-mono text-[0.5rem] tracking-wider text-muted-foreground">
          {lat.toFixed(4)}° N
        </span>
        <span className="font-mono text-[0.5rem] tracking-wider text-muted-foreground">
          {lng.toFixed(4)}° E
        </span>
      </div>

      {/* LOCATION (largest, 12 o'clock) */}
      <SitePlanNode
        coordLabel="A2 · LOC"
        label="LOCATION"
        icon={MapPin}
        className="absolute left-1/2 top-[1.5%] w-[44%] -translate-x-1/2 [height:28%] ring-1 ring-gold/30"
      >
        <p className="font-display text-sm leading-snug text-foreground text-pretty sm:text-base">
          {branch.address}
        </p>
        {branch.landmark && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[0.65rem] text-muted-foreground">
            <Navigation className="mt-0.5 h-3 w-3 shrink-0 text-gold/80" />
            <span className="text-pretty">{branch.landmark}</span>
          </p>
        )}
        {services.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {services.slice(0, 4).map((s) => (
              <span
                key={s}
                className="rounded-full border border-gold/25 bg-gold/[0.05] px-1.5 py-0.5 font-mono text-[0.45rem] uppercase tracking-wider text-gold/90"
              >
                {s}
              </span>
            ))}
          </div>
        )}
        <a
          href={directionsUrl(branch)}
          target="_blank"
          rel="noreferrer"
          className="btn-gold mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.65rem] font-semibold"
        >
          <Navigation className="h-3 w-3" />
          GET DIRECTIONS
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </SitePlanNode>

      {/* HOURS (2 o'clock) */}
      <SitePlanNode
        coordLabel="B1 · HRS"
        label="HOURS"
        icon={Clock}
        className="absolute right-[2%] top-[8%] w-[26%] [height:24%]"
      >
        <p className="text-[0.7rem] leading-relaxed text-foreground/90 text-pretty">
          {branch.hours ?? "Open daily"}
        </p>
      </SitePlanNode>

      {/* CALL (3 o'clock) */}
      <SitePlanNode
        coordLabel="C2 · TEL"
        label="CALL"
        icon={Phone}
        className="absolute right-[1.5%] top-1/2 w-[24%] -translate-y-1/2 [height:22%]"
      >
        <ul className="flex flex-col gap-0.5">
          {phones.map((p) => (
            <li key={p}>
              <a
                href={`tel:${p.replace(/[^+\d]/g, "")}`}
                className="text-[0.7rem] text-champagne transition-[color,filter] duration-300 hover:text-gold-bright hover:drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.55)]"
              >
                {p}
              </a>
            </li>
          ))}
        </ul>
      </SitePlanNode>

      {/* EMAIL (4 o'clock) */}
      <SitePlanNode
        coordLabel="C3 · EML"
        label="EMAIL"
        icon={Mail}
        className="absolute bottom-[8%] right-[2%] w-[26%] [height:24%]"
      >
        <ul className="flex flex-col gap-0.5">
          {emails.map((e) => (
            <li key={e}>
              <a
                href={`mailto:${e}`}
                className="break-all text-[0.65rem] text-foreground/90 transition-colors hover:text-gold-bright"
              >
                {e}
              </a>
            </li>
          ))}
        </ul>
      </SitePlanNode>

      {/* TELEGRAM (6 o'clock) */}
      {branch.telegram && (
        <SitePlanNode
          coordLabel="B3 · TGM"
          label="TELEGRAM"
          icon={Send}
          className="absolute bottom-[1.5%] left-1/2 w-[26%] -translate-x-1/2 [height:22%]"
        >
          <a
            href={`https://t.me/${stripAt(branch.telegram)}`}
            target="_blank"
            rel="noreferrer"
            className="block text-[0.7rem] text-foreground/90 transition-colors hover:text-gold-bright"
          >
            {branch.telegram}
          </a>
        </SitePlanNode>
      )}

      {/* INSTAGRAM (8 o'clock) */}
      {branch.instagram && (
        <SitePlanNode
          coordLabel="A3 · INS"
          label="INSTAGRAM"
          icon={Instagram}
          className="absolute bottom-[8%] left-[2%] w-[26%] [height:24%]"
        >
          <a
            href={`https://instagram.com/${stripAt(branch.instagram)}`}
            target="_blank"
            rel="noreferrer"
            className="block text-[0.7rem] text-foreground/90 transition-colors hover:text-gold-bright"
          >
            {branch.instagram}
          </a>
        </SitePlanNode>
      )}

      {/* FACEBOOK (9 o'clock) */}
      {branch.facebook && (
        <SitePlanNode
          coordLabel="A2 · FBK"
          label="FACEBOOK"
          icon={Facebook}
          className="absolute left-[1.5%] top-1/2 w-[24%] -translate-y-1/2 [height:22%]"
        >
          <a
            href={normalizeUrl(branch.facebook)}
            target="_blank"
            rel="noreferrer"
            className="block break-all text-[0.65rem] text-foreground/90 transition-colors hover:text-gold-bright"
          >
            {stripProtocol(branch.facebook)}
          </a>
        </SitePlanNode>
      )}

      {/* WEBSITE (10 o'clock) */}
      {branch.website && (
        <SitePlanNode
          coordLabel="A1 · WEB"
          label="WEBSITE"
          icon={Globe}
          className="absolute left-[2%] top-[8%] w-[26%] [height:24%]"
        >
          <a
            href={normalizeUrl(branch.website)}
            target="_blank"
            rel="noreferrer"
            className="block break-all text-[0.65rem] text-foreground/90 transition-colors hover:text-gold-bright"
          >
            {stripProtocol(branch.website)}
          </a>
        </SitePlanNode>
      )}

      {/* Subtle branch-kind badge floating in a corner */}
      <div className="absolute right-[2%] top-[1.5%] z-10">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.55rem] font-medium uppercase tracking-[0.18em] ${badge.className}`}
        >
          <Building2 className="h-3 w-3" />
          {badge.label}
        </span>
      </div>
    </div>
  );
}

// ─── Mobile: Vertical subway map ─────────────────────────────
// Storefront = central station at the top. Central vertical line drops down
// to a series of station dots. Each contact method branches off alternately
// left/right. LOCATION is the first station — full-width, largest.

type SubwayStop = {
  coordLabel: string;
  label: string;
  side: "left" | "right";
  icon: LucideIcon;
  content: ReactNode;
};

function SubwayMobile({
  branch,
  theme,
  editing = false,
  editData = {},
  onFieldChange,
}: {
  branch: Branch;
  theme: BranchTheme;
  editing?: boolean;
  editData?: Record<string, string>;
  onFieldChange?: (field: string, value: string) => void;
}) {
  // When editing, use editData values; otherwise use branch values
  const getVal = (field: string, fallback: string) =>
    editing && editData[field] !== undefined ? editData[field] : fallback;

  const phones = splitList(getVal("phones", branch.phones));
  const emails = splitList(getVal("emails", branch.emails ?? ""));
  const services = splitList(getVal("services", branch.services ?? ""));
  const lat = branch.mapLat ?? 9.0085;
  const lng = branch.mapLng ?? 38.7641;
  const lbl = branchLabel(branch);

  // Helper: editable text span that updates editData on blur
  const EditableText = ({
    field,
    value,
    className = "",
    multiline = false,
  }: {
    field: string;
    value: string;
    className?: string;
    multiline?: boolean;
  }) => {
    if (!editing) {
      return <span className={className}>{value}</span>;
    }
    return (
      <span
        contentEditable
        suppressContentEditableWarning
        className={`hey-editable ${className}`}
        onBlur={(e) => {
          const text = multiline
            ? e.currentTarget.innerText.replace(/\u00a0/g, " ")
            : e.currentTarget.textContent ?? "";
          onFieldChange?.(field, text.trim());
        }}
        onKeyDown={(e) => {
          if (!multiline && e.key === "Enter") {
            e.preventDefault();
            (e.currentTarget as HTMLElement).blur();
          }
        }}
        dangerouslySetInnerHTML={{ __html: value.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br />") }}
      />
    );
  };

  const stops: SubwayStop[] = [];
  stops.push({
    coordLabel: "S02",
    label: "HOURS",
    side: "left",
    icon: Clock,
    content: <p className="text-sm text-foreground/90 text-pretty"><EditableText field="hours" value={getVal("hours", branch.hours ?? "Open daily")} multiline /></p>,
  });
  stops.push({
    coordLabel: "S03",
    label: "CALL",
    side: "right",
    icon: Phone,
    content: (
      <div className="flex flex-col gap-0.5">
        <EditableText field="phones" value={phones.join(", ")} className="text-sm text-foreground/90" multiline />
      </div>
    ),
  });
  stops.push({
    coordLabel: "S04",
    label: "EMAIL",
    side: "left",
    icon: Mail,
    content: (
      <div className="flex flex-col gap-0.5">
        <EditableText field="emails" value={emails.join(", ")} className="break-all text-xs text-foreground/90" multiline />
      </div>
    ),
  });
  if (getVal("telegram", branch.telegram ?? "")) {
    stops.push({
      coordLabel: "S05",
      label: "TELEGRAM",
      side: "right",
      icon: Send,
      content: <EditableText field="telegram" value={getVal("telegram", branch.telegram ?? "")} className="block text-sm text-foreground/90" />,
    });
  }
  if (getVal("instagram", branch.instagram ?? "")) {
    stops.push({
      coordLabel: "S06",
      label: "INSTAGRAM",
      side: "left",
      icon: Instagram,
      content: <EditableText field="instagram" value={getVal("instagram", branch.instagram ?? "")} className="block text-sm text-foreground/90" />,
    });
  }
  if (getVal("facebook", branch.facebook ?? "")) {
    stops.push({
      coordLabel: "S07",
      label: "FACEBOOK",
      side: "right",
      icon: Facebook,
      content: <EditableText field="facebook" value={getVal("facebook", branch.facebook ?? "")} className="block break-all text-xs text-foreground/90" />,
    });
  }
  if (getVal("website", branch.website ?? "")) {
    stops.push({
      coordLabel: "S08",
      label: "WEBSITE",
      side: "left",
      icon: Globe,
      content: <EditableText field="website" value={getVal("website", branch.website ?? "")} className="block break-all text-xs text-foreground/90" />,
    });
  }

  return (
    <div className="mx-auto max-w-md">
      {/* Top: ONE MOBILE STOREFRONT station */}
      <div className="relative mb-2 flex justify-center">
        <div className="card-luxe relative z-10 w-[82%] rounded-2xl border-gold-hairline px-4 py-3 text-center shadow-gold-deep">
          <span className="font-mono text-[0.5rem] uppercase tracking-[0.3em] text-champagne/90">
            Flagship Station · Origin
          </span>
          <h3 className="mt-1 font-display text-lg text-foreground">
            {lbl.line1}{" "}
            <span className="text-gold-gradient italic">{lbl.line2}</span>
          </h3>
          <span className="font-mono text-[0.55rem] tracking-wider text-muted-foreground">
            {lat.toFixed(4)}° N · {lng.toFixed(4)}° E
          </span>
        </div>
      </div>

      {/* Subway line + stops */}
      <div className="relative">
        {/* central vertical line */}
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-gradient-to-b from-gold/70 via-gold/40 to-gold/15" />

        {/* LOCATION — full width centered (largest, S01) */}
        <div className="relative mb-4 mt-3">
          {/* station dot above the box */}
          <div className="absolute left-1/2 -top-1.5 z-20 -translate-x-1/2">
            <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-gold bg-background shadow-[0_0_14px_oklch(0.84_0.14_76/0.65)]">
              <div className="h-1.5 w-1.5 rounded-full bg-gold-bright" />
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="card-luxe relative z-0 mx-auto mt-3 w-[92%] rounded-2xl border-gold-hairline p-4 transition-shadow duration-300 hover:shadow-[0_0_0_1px_oklch(0.85_0.13_76/0.45),0_12px_34px_-12px_oklch(0.7_0.16_58/0.55),0_26px_60px_-22px_oklch(0.78_0.15_70/0.5)]"
          >
            <div className="flex items-center justify-between border-b border-gold/30 pb-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-jewel-emerald drop-shadow-[0_0_6px_oklch(0.72_0.12_165/0.45)]" />
                <span className="font-mono text-[0.55rem] uppercase tracking-[0.25em] text-gold-bright">
                  LOCATION · S01
                </span>
              </div>
              <span className="eyebrow-luxe">A2 · ORIGIN</span>
            </div>
            <p className="mt-2 font-display text-base leading-snug text-foreground text-pretty">
              <EditableText field="address" value={getVal("address", branch.address)} className="font-display text-base leading-snug text-foreground" multiline />
            </p>
            {(getVal("landmark", branch.landmark ?? "")) && (
              <p className="mt-1.5 flex items-start gap-1.5 text-[0.65rem] text-muted-foreground">
                <Navigation className="mt-0.5 h-3 w-3 shrink-0 text-gold/80" />
                <EditableText field="landmark" value={getVal("landmark", branch.landmark ?? "")} className="text-pretty text-[0.65rem] text-muted-foreground" multiline />
              </p>
            )}
            {services.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {services.slice(0, 4).map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-gold/40 bg-gold/[0.07] px-1.5 py-0.5 font-mono text-[0.5rem] uppercase tracking-wider text-gold/90"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
            <a
              href={directionsUrl(branch)}
              target="_blank"
              rel="noreferrer"
              className="btn-gold mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Navigation className="h-3.5 w-3.5" />
              GET DIRECTIONS
            </a>
          </motion.div>
        </div>

        {/* Branch stops (alternating left/right) */}
        <ul className="relative flex flex-col gap-4">
          {stops.map((stop) => {
            const Icon = stop.icon;
            const isRight = stop.side === "right";
            return (
              <li key={stop.coordLabel} className="relative">
                {/* station dot — on the central line */}
                <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                  <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-gold bg-background shadow-[0_0_12px_oklch(0.84_0.14_76/0.6)]">
                    <div className="h-1 w-1 rounded-full bg-gold-bright" />
                  </div>
                </div>
                {/* branch stub */}
                <div
                  className={`absolute top-1/2 h-px w-[10%] -translate-y-1/2 bg-gold/60 ${
                    isRight ? "left-1/2" : "right-1/2"
                  }`}
                />
                {/* content box */}
                <motion.div
                  initial={{ opacity: 0, x: isRight ? 12 : -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className={`card-luxe relative w-[42%] rounded-xl border-gold-hairline p-3 transition-shadow duration-300 hover:shadow-[0_0_0_1px_oklch(0.85_0.13_76/0.4),0_10px_30px_-12px_oklch(0.7_0.16_58/0.5),0_22px_54px_-20px_oklch(0.78_0.15_70/0.45)] ${
                    isRight ? "ml-auto" : "mr-auto"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-gold/30 pb-1">
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3 w-3 text-gold drop-shadow-[0_0_5px_oklch(0.84_0.14_76/0.35)]" />
                      <span className="font-mono text-[0.5rem] uppercase tracking-[0.2em] text-gold-bright">
                        {stop.label}
                      </span>
                    </div>
                    <span className="eyebrow-luxe">{stop.coordLabel}</span>
                  </div>
                  <div className="mt-1.5">{stop.content}</div>
                </motion.div>
              </li>
            );
          })}
        </ul>

        {/* terminator */}
        <div className="relative mt-4 flex justify-center">
          <div className="relative z-10 flex h-5 w-5 items-center justify-center rounded-full border border-gold/50 bg-background shadow-[0_0_10px_oklch(0.84_0.14_76/0.4)]">
            <div className="h-1.5 w-1.5 rounded-full bg-gold/70" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main section ────────────────────────────────────────────

const BRANCH_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";

export function ContactSection({ branches }: { branches: Branch[] }) {
  const initialIdx = (() => {
    const i = branches.findIndex((b) => b.kind === "storefront");
    if (i >= 0) return i;
    return Math.min(1, Math.max(0, branches.length - 1));
  })();
  const [selected, setSelected] = useState(initialIdx);
  const [autoCycle, setAutoCycle] = useState(true);
  const branch = branches[selected];

  // ── Inline editing state ──
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function startEdit() {
    setPwOpen(true);
    setPw("");
    setPwError(false);
  }

  function tryAuth() {
    if (pw === BRANCH_PASSWORD) {
      setPwOpen(false);
      setPw("");
      setPwError(false);
      setEditing(true);
      // Snapshot current branch data into editData
      const b = branch;
      setEditData({
        name: b.name,
        address: b.address,
        phones: b.phones,
        emails: b.emails ?? "",
        hours: b.hours ?? "",
        landmark: b.landmark ?? "",
        services: b.services ?? "",
        telegram: b.telegram ?? "",
        instagram: b.instagram ?? "",
        facebook: b.facebook ?? "",
        website: b.website ?? "",
      });
    } else {
      setPwError(true);
    }
  }

  function updateField(field: string, value: string) {
    setEditData((prev) => ({ ...prev, [field]: value }));
  }

  async function saveBranch() {
    if (!branch) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/branches?pw=${BRANCH_PASSWORD}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: branch.id, ...editData }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSaved(true);
      setTimeout(() => {
        setEditing(false);
        setSaved(false);
        // Reload to show updated data
        window.location.reload();
      }, 800);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setEditing(false);
    setEditData({});
  }

  // Auto-cycle through branches: fast first cycle through all 3, then manual
  useEffect(() => {
    if (!autoCycle || branches.length <= 1) return;
    const timer = setTimeout(() => {
      setSelected((prev) => {
        const next = (prev + 1) % branches.length;
        return next;
      });
    }, 3000); // 3s per branch
    return () => clearTimeout(timer);
  }, [selected, autoCycle, branches.length]);

  // Stop auto-cycling after going through all branches once
  useEffect(() => {
    if (autoCycle && selected === initialIdx && branches.length > 1) {
      // We've cycled back to start — stop auto-cycling
      const timer = setTimeout(() => setAutoCycle(false), 100);
      return () => clearTimeout(timer);
    }
  }, [selected, autoCycle, initialIdx, branches.length]);

  // Manual selection stops auto-cycle
  const handleSelect = (idx: number) => {
    setAutoCycle(false);
    setSelected(idx);
  };

  // Different accent colors per branch kind — MAISON metal family
  const branchAccents: Record<string, string> = {
    "head-office": "oklch(0.75 0.15 84)", // gold
    storefront: "oklch(0.85 0.015 250)", // silver
    overflow: "oklch(0.78 0.08 88)", // champagne
  };
  const accentColor = branchAccents[branch.kind] ?? "oklch(0.75 0.15 84)";
  const theme = kindMeta(branch.kind).theme;

  if (!branch) return null;

  return (
    <section
      id="contact"
      data-tone="contact"
      className="relative overflow-hidden border-y border-white/[0.06] py-16 sm:py-24"
      style={{
        background: theme.bg,
        transition: "background 0.6s ease",
      }}
    >
      {/* Premium textured overlay — changes per branch */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: theme.texture,
          backgroundSize: theme.textureSize,
        }}
      />
      {/* Soft accent glow — animated breathe */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
        style={{
          background: theme.glow,
          animation: "hey-pulse 6s ease-in-out infinite",
        }}
      />
      {/* Vignette to focus the center */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.15) 100%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          {/* Section header — same structure, luxury finish */}
          <div className="flex flex-col items-start gap-3">
            <span className="font-mono text-[0.6rem] tracking-[0.25em] text-muted-foreground/70">
              12 — Connect
            </span>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/60" />
              <span className="eyebrow-luxe">Let&apos;s Connect</span>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/60" />
            </div>
            <h2 className="font-display text-[clamp(1.75rem,6vw,3.5rem)] font-light leading-[1.02] tracking-tight text-foreground text-balance">
              Step into our{" "}
              <span className="text-gold-gradient italic">flagship.</span>
            </h2>
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              A site plan of every line into ONE Mobile — address, hours, phones, email and socials, all plotted on one coordinate system.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-8">
            <BranchTabs
              branches={branches}
              selected={selected}
              onSelect={handleSelect}
            />
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={branch.id}
            initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -20, filter: "blur(6px)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-10"
          >
            {/* E button — always visible at 45% opacity. One click → password → inline editing. */}
            {!editing && (
              <button
                onClick={startEdit}
                className="absolute right-0 top-0 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 bg-card/80 text-gold opacity-45 backdrop-blur-md transition-all hover:opacity-100 hover:bg-gold hover:text-[oklch(0.15_0.02_55)] hover:shadow-[0_10px_30px_-10px_oklch(0.78_0.15_70/0.55)]"
                aria-label="Edit this branch"
                title="Edit branch info"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Subway map layout — used on ALL screen sizes.
                The user loves the mobile vertical-subway design, so we
                use it on desktop too. Centered with a max-width so it
                looks premium on large screens. */}
            <div className="relative mx-auto max-w-md">
              {/* ambient jewel radiance behind the subway diagram */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[38rem] w-full aura-jewel animate-glow-breathe" />
              </div>
              <SubwayMobile
                branch={branch}
                theme={theme}
                editing={editing}
                editData={editData}
                onFieldChange={updateField}
              />
            </div>

            {/* Save / Cancel bar — only when editing */}
            {editing && (
              <div className="mx-auto mt-4 flex max-w-md gap-2">
                <button
                  onClick={saveBranch}
                  disabled={saving || saved}
                  className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : saved ? (
                    <>
                      <Check className="h-4 w-4" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save changes
                    </>
                  )}
                </button>
                <button
                  onClick={cancelEdit}
                  className="rounded-full border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Password modal for branch editing */}
        <AnimatePresence>
          {pwOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6"
            >
              <div
                className="absolute inset-0 bg-black/90 backdrop-blur-md"
                onClick={() => setPwOpen(false)}
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", damping: 26, stiffness: 280 }}
                className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border-gold-hairline surface-obsidian grain p-6 text-center shadow-gold-deep"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gradient-to-br from-gold/20 to-amber/10 text-gold-bright shadow-[inset_0_1px_0_0_oklch(0.97_0.03_90/0.2)]">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg text-foreground">Edit branch access</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Enter the password to edit this branch's contact info.
                </p>
                <div className="relative mt-5">
                  <input
                    type={showPw ? "text" : "password"}
                    value={pw}
                    autoFocus
                    onChange={(e) => {
                      setPw(e.target.value);
                      setPwError(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") tryAuth();
                    }}
                    placeholder="Password"
                    className={`w-full rounded-full border bg-card/50 py-3 pl-5 pr-12 text-center text-foreground placeholder:text-muted-foreground focus:outline-none ${
                      pwError
                        ? "border-[oklch(0.62_0.22_25)] focus:ring-2 focus:ring-[oklch(0.62_0.22_25)]/30"
                        : "border-border focus:border-gold/60 focus:ring-2 focus:ring-gold/25"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {pwError && (
                  <p className="mt-2 text-xs text-[oklch(0.7_0.2_25)]">Wrong password.</p>
                )}
                <button
                  onClick={tryAuth}
                  disabled={!pw}
                  className="btn-gold mt-4 w-full rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-40"
                >
                  Unlock
                </button>
                <button
                  onClick={() => setPwOpen(false)}
                  className="mt-2 w-full rounded-full px-5 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  Cancel
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx global>{`
        @keyframes hey-pulse {
          0%, 100% { opacity: 0.6; transform: translate(-50%, -50%) scale(1); }
          50% { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
        }
      `}</style>
    </section>
  );
}
