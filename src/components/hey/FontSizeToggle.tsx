"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Type, X } from "lucide-react";

type Size = "sm" | "md" | "lg";

const SIZES: { key: Size; label: string; scale: number; sample: string }[] = [
  { key: "sm", label: "A", scale: 0.9, sample: "Small" },
  { key: "md", label: "A", scale: 1, sample: "Default" },
  { key: "lg", label: "A", scale: 1.15, sample: "Large" },
];

const STORAGE_KEY = "hey-font-size";

/** Font-size accessibility toggle — scales root font size for readability. */
export function FontSizeToggle() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<Size>("md");

  // Load saved preference on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Size | null;
    if (saved && SIZES.some((s) => s.key === saved)) {
       
      setSize(saved);
    }
  }, []);

  // Apply font scale to root element
  useEffect(() => {
    const config = SIZES.find((s) => s.key === size);
    if (config) {
      document.documentElement.style.fontSize = `${16 * config.scale}px`;
      localStorage.setItem(STORAGE_KEY, size);
    }
  }, [size]);

  return (
    <div className="fixed bottom-40 right-6 z-20 hidden sm:block">
      <AnimatePresence mode="wait">
        {open ? (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className="flex items-center gap-1 rounded-full border border-border bg-card/80 p-1.5 backdrop-blur-xl"
          >
            {SIZES.map((s) => (
              <button
                key={s.key}
                onClick={() => {
                  setSize(s.key);
                  setTimeout(() => setOpen(false), 300);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[0.6rem] uppercase tracking-widest transition-colors ${
                  size === s.key
                    ? "bg-bronze text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                style={{ fontSize: s.key === "lg" ? "0.75rem" : s.key === "sm" ? "0.55rem" : "0.6rem" }}
                aria-label={`${s.sample} font size`}
              >
                <Type className="h-3 w-3" />
                {s.sample}
              </button>
            ))}
            <button
              onClick={() => setOpen(false)}
              className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Close font size toggle"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ) : (
          <motion.button
            key="button"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-bronze backdrop-blur-xl transition-colors hover:bg-bronze hover:text-white"
            aria-label="Adjust font size"
            title="Text size"
          >
            <Type className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
