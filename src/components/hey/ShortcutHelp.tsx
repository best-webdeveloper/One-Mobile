"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Keyboard, Search, Heart, GitCompare, ArrowUp } from "lucide-react";

const SHORTCUTS = [
  {
    icon: Search,
    keys: ["⌘", "K"],
    label: "Open product search",
  },
  {
    icon: Heart,
    keys: ["Click", "♥"],
    label: "Add product to wishlist",
  },
  {
    icon: GitCompare,
    keys: ["Click", "⇄"],
    label: "Add product to comparison",
  },
  {
    icon: ArrowUp,
    keys: ["Scroll", "↑"],
    label: "Back to top appears after 800px",
  },
  {
    icon: Keyboard,
    keys: ["?"],
    label: "Toggle this shortcuts panel",
  },
  {
    icon: X,
    keys: ["Esc"],
    label: "Close any open panel",
  },
];

/** Keyboard shortcut help overlay — press ? to toggle. */
export function ShortcutHelp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // ? key (Shift+/) toggles the panel
      if (e.key === "?" && !e.metaKey && !e.ctrlKey) {
        // Don't trigger if typing in an input
        const target = e.target as HTMLElement;
        if (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable
        )
          return;
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-border surface-obsidian grain shadow-luxe"
          >
            {/* header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-bronze/30 bg-bronze/10 text-bronze">
                  <Keyboard className="h-4 w-4" />
                </div>
                <h3 className="font-display text-base text-foreground">
                  Keyboard Shortcuts
                </h3>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close shortcuts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* shortcuts list */}
            <div className="p-5">
              <ul className="flex flex-col gap-3">
                {SHORTCUTS.map((s, i) => {
                  const Icon = s.icon;
                  return (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card/60 text-bronze">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="flex-1 text-sm text-foreground/80">
                        {s.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {s.keys.map((k, j) => (
                          <kbd
                            key={j}
                            className="rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[0.65rem] text-foreground"
                          >
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
              <p className="mt-4 text-center font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground">
                Press ? anytime to toggle this panel
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
