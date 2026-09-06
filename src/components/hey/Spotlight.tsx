"use client";

import { useRef, type ReactNode } from "react";

/**
 * Cursor-following spotlight wrapper — adds a soft bronze radial glow
 * that follows the mouse position over the element. Premium micro-interaction.
 *
 * Usage: wrap any card/element. The spotlight appears on hover via CSS
 * custom property --mx/--my updated on mousemove.
 */
export function Spotlight({
  children,
  className = "",
  color = "oklch(0.78 0.15 84 / 0.12)",
  size = 320,
}: {
  children: ReactNode;
  className?: string;
  color?: string;
  size?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={`group/spotlight relative ${className}`}
    >
      {/* spotlight layer — visible only on hover */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100"
        style={{
          background: `radial-gradient(${size}px circle at var(--mx, 50%) var(--my, 50%), ${color}, transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}
