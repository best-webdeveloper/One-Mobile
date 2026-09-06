"use client";

/**
 * OriginalOnly — now renders the ONE Mobile "100% Trusted" mark.
 * "100%" and "Trusted" each get a different color from a rotating palette.
 * Usage: <OriginalOnly size="sm" /> or <OriginalOnly size="lg" variant={2} />
 */

const COLOR_PAIRS: [string, string][] = [
  ["oklch(0.8 0.14 85)", "oklch(0.93 0.045 80)"],     // gold + champagne
  ["oklch(0.74 0.13 155)", "oklch(0.85 0.08 140)"],   // emerald + mint
  ["oklch(0.66 0.18 22)", "oklch(0.85 0.07 30)"],     // ruby + blush
  ["oklch(0.68 0.13 42)", "oklch(0.85 0.08 62)"],     // copper + peach
  ["oklch(0.9 0.02 78)", "oklch(0.8 0.13 82)"],       // platinum + gold
  ["oklch(0.77 0.09 35)", "oklch(0.92 0.03 75)"],     // rose gold + pearl
  ["oklch(0.7 0.05 120)", "oklch(0.8 0.11 85)"],      // sage + gold
  ["oklch(0.68 0.16 330)", "oklch(0.74 0.13 150)"],   // magenta + emerald
];

export function OriginalOnly({
  size = "sm",
  variant = 0,
  className = "",
  withHash = true,
}: {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  variant?: number;
  className?: string;
  withHash?: boolean;
}) {
  const [color1, color2] = COLOR_PAIRS[variant % COLOR_PAIRS.length];

  const sizes: Record<string, string> = {
    xs: "text-[0.5rem]",
    sm: "text-[0.6rem]",
    md: "text-xs",
    lg: "text-sm",
    xl: "text-base",
  };

  return (
    <span
      className={`font-mono uppercase tracking-[0.2em] font-bold ${sizes[size]} ${className}`}
    >
      <span style={{ color: color1 }}>100%</span>{" "}
      <span style={{ color: color2 }}>Trusted</span>
    </span>
  );
}

/**
 * OriginalOnlyText — for inline use in body text (not uppercase, not mono).
 * "100%" and "Trusted" get different colors.
 */
export function OriginalOnlyText({
  variant = 0,
  className = "",
}: {
  variant?: number;
  className?: string;
}) {
  const [color1, color2] = COLOR_PAIRS[variant % COLOR_PAIRS.length];
  return (
    <span className={className}>
      <span style={{ color: color1, fontWeight: 600 }}>100%</span>{" "}
      <span style={{ color: color2, fontWeight: 600 }}>Trusted</span>
    </span>
  );
}
