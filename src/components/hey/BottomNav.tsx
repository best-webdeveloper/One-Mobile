"use client";

import { motion } from "framer-motion";
import { Home, ShoppingBag, LayoutGrid } from "lucide-react";

export type MobileTab = "home" | "products" | "slidy";

const TABS: { key: MobileTab; label: string; icon: typeof Home }[] = [
  { key: "home", label: "Home", icon: Home },
  { key: "products", label: "Products", icon: ShoppingBag },
  { key: "slidy", label: "Explore", icon: LayoutGrid },
];

/** Bottom navigation bar — Home, Products, Explore.
 *  Visible on ALL screen sizes (mobile + desktop).
 *  Animates in from the bottom when the page loads.
 *  (Admin access lives ONLY in the footer — a hidden clickable word.) */
export function BottomNav({
  active,
  onChange,
}: {
  active: MobileTab;
  onChange: (tab: MobileTab) => void;
}) {
  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4, type: "spring", damping: 24, stiffness: 260 }}
      className="fixed inset-x-0 bottom-0 z-50"
    >
      {/* richer glass — blur + saturate boost + warm tint */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-xl backdrop-saturate-150" />
      {/* top gold hairline */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent" />
      <nav className="relative mx-auto flex max-w-md items-center justify-around px-3 pb-[env(safe-area-inset-bottom)] pt-2">
        {TABS.map((tab, i) => {
          const Icon = tab.icon;
          const isActive = active === tab.key;
          return (
            <motion.button
              key={tab.key}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 + i * 0.08, type: "spring", damping: 22, stiffness: 280 }}
              onClick={() => onChange(tab.key)}
              className="group relative flex flex-1 flex-col items-center gap-1 py-2"
              aria-label={tab.label}
            >
              {/* breathing gold aura behind the active icon */}
              {isActive && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="h-10 w-10 rounded-full aura-gold animate-glow-breathe" />
                </span>
              )}
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-active"
                  className="absolute -top-0 h-[3px] w-8 rounded-full bg-gradient-to-r from-gold-bright via-gold to-amber shadow-[0_0_12px_oklch(0.84_0.14_76/0.85)]"
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                />
              )}
              <Icon
                className={`h-5 w-5 transition-colors ${
                  isActive
                    ? "text-champagne drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.45)]"
                    : "text-muted-foreground group-hover:text-champagne/80"
                }`}
              />
              <span
                className={`text-[0.65rem] font-medium tracking-wide transition-colors ${
                  isActive ? "text-gold" : "text-muted-foreground group-hover:text-champagne/70"
                }`}
              >
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </motion.div>
  );
}
