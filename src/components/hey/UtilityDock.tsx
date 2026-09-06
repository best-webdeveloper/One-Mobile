"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Search,
  MessageCircle,
  Type,
  Heart,
  ArrowUp,
} from "lucide-react";

/**
 * Utility Dock — a premium floating action button (FAB) that consolidates
 * multiple floating tools into one expandable dock to reduce visual clutter.
 *
 * Consolidates: search (Cmd+K), live chat, font-size toggle, wishlist, back-to-top.
 * The main FAB shows a "+" icon; clicking expands radial action buttons.
 */
export function UtilityDock({
  onSearch,
  onChat,
  onFont,
  onWishlist,
  onBackTop,
  showBackTop,
  wishlistCount,
}: {
  onSearch: () => void;
  onChat: () => void;
  onFont: () => void;
  onWishlist: () => void;
  onBackTop: () => void;
  showBackTop: boolean;
  wishlistCount: number;
}) {
  const [open, setOpen] = useState(false);

  // Close dock when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const actions = [
    {
      icon: Search,
      label: "Search (⌘K)",
      onClick: () => {
        onSearch();
        setOpen(false);
      },
      color: "text-gold",
    },
    {
      icon: MessageCircle,
      label: "Live Chat",
      onClick: () => {
        onChat();
        setOpen(false);
      },
      color: "text-gold",
    },
    {
      icon: Heart,
      label: `Wishlist${wishlistCount > 0 ? ` (${wishlistCount})` : ""}`,
      onClick: () => {
        onWishlist();
        setOpen(false);
      },
      color: "text-[oklch(0.7_0.2_25)]",
      badge: wishlistCount > 0 ? wishlistCount : undefined,
    },
    {
      icon: Type,
      label: "Text Size",
      onClick: () => {
        onFont();
        setOpen(false);
      },
      color: "text-gold",
    },
    ...(showBackTop
      ? [
          {
            icon: ArrowUp,
            label: "Back to Top",
            onClick: () => {
              onBackTop();
              setOpen(false);
            },
            color: "text-gold",
          },
        ]
      : []),
  ];

  return (
    <div className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-2">
      {/* Expanded action buttons — stack upward */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-end gap-2"
          >
            {actions.map((a, i) => {
              const Icon = a.icon;
              return (
                <motion.button
                  key={a.label}
                  initial={{ opacity: 0, y: 20, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.6 }}
                  transition={{ delay: i * 0.04, type: "spring", damping: 22, stiffness: 300 }}
                  onClick={a.onClick}
                  className="group flex items-center gap-2.5"
                >
                  {/* label pill */}
                  <span className="hidden rounded-full border border-[var(--gold-hairline)] bg-card/90 px-3 py-1.5 font-mono text-[0.6rem] uppercase tracking-widest text-gold shadow-[0_4px_16px_-8px_oklch(0_0_0/0.6)] backdrop-blur-md transition-opacity sm:block">
                    {a.label}
                  </span>
                  {/* icon button */}
                  <span className={`relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--gold-hairline)] bg-card/90 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)] ${a.color}`}>
                    <Icon className="h-4 w-4" />
                    {a.badge && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[oklch(0.62_0.22_25)] px-1 text-[0.55rem] font-bold text-white">
                        {a.badge}
                      </span>
                    )}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main FAB */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative flex h-12 w-12 items-center justify-center rounded-full border border-gold-bright/60 text-[oklch(0.15_0.02_55)] transition-transform duration-300"
        style={{
          background:
            "linear-gradient(180deg, oklch(0.88 0.06 88) 0%, oklch(0.72 0.15 84) 48%, oklch(0.58 0.16 55) 100%)",
          boxShadow:
            "0 0 0 1px oklch(0.93 0.02 78 / 0.3), 0 1px 0 0 oklch(0.98 0.01 78 / 0.6) inset, 0 -1px 0 0 oklch(0.5 0.12 340 / 0.5) inset, 0 8px 26px -6px oklch(0.7 0.15 84 / 0.55), 0 18px 44px -14px oklch(0.78 0.15 84 / 0.5)",
        }}
        aria-label={open ? "Close utility menu" : "Open utility menu"}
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
              <Plus className="h-5 w-5" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
