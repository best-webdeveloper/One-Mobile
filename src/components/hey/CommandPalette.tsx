"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  X,
  Smartphone,
  Laptop,
  Mic,
  Headphones,
  Watch,
  Camera,
  type LucideIcon,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { formatETB } from "@/lib/brand";
import { useAllProducts } from "@/hooks/use-all-products";

const CATEGORY_ICON: Record<string, LucideIcon> = {
  mobile: Smartphone,
  computer: Laptop,
  creator: Mic,
  accessory: Headphones,
  premium: Watch,
};

function highlight(text: string, q: string) {
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm bg-gold/25 px-0.5 text-gold">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function CommandPalette({
  products,
  onOpenProduct,
}: {
  products: Product[];
  onOpenProduct: (p: Product) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  // Bootstrap only ships a curated subset. When the palette opens we
  // lazily fetch the full catalog so search results aren't limited to
  // the ~60 featured items. The result is cached module-level so the
  // second open is instant.
  const fullList = useAllProducts(open);
  const searchPool = fullList ?? products;

  // Global Cmd/Ctrl+K to open, Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Lock scroll + reset when opened
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      // reset query/active on open — mount-time sync with external UI state
       
      setQ("");
      setActive(0);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const results = useMemo(() => {
    const ql = q.trim().toLowerCase();
    if (!ql) {
      // show featured + recent categories when empty
      return searchPool.filter((p) => p.featured).slice(0, 8);
    }
    return searchPool
      .filter((p) => {
        const hay = `${p.name} ${p.brand ?? ""} ${p.tags ?? ""} ${
          p.category
        } ${p.subBrand ?? ""}`.toLowerCase();
        return hay.includes(ql);
      })
      .slice(0, 8);
  }, [q, searchPool]);

  // Keyboard navigation within results
  const onKeyNav = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      } else if (e.key === "Enter" && results[active]) {
        e.preventDefault();
        const p = results[active];
        setOpen(false);
        onOpenProduct(p);
      }
    },
    [results, active, onOpenProduct]
  );

  return (
    <>
      {/* Floating trigger button — bottom right */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.5 }}
        onClick={() => setOpen(true)}
        className="hide-on-dock group fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full border border-[var(--gold-hairline)] bg-card/95 px-4 py-2.5 text-xs font-medium text-muted-foreground backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:text-foreground hover:shadow-[0_0_20px_-8px_oklch(0.84_0.14_76/0.6)]"
        aria-label="Open search (Cmd+K)"
      >
        <Search className="h-4 w-4 text-gold" />
        <span className="hidden sm:inline">Search devices</span>
        <kbd className="ml-1 hidden items-center gap-0.5 rounded border border-gold/25 bg-gold/5 px-1.5 py-0.5 font-mono text-[0.6rem] text-gold/80 sm:flex">
          ⌘K
        </kbd>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]"
          >
            <div
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
              onClick={() => setOpen(false)}
            />
            {/* ambient gold pool over the scrim — jewelry-case light */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_0%,oklch(0.84_0.14_76/0.1),transparent_70%)]"
            />
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.97 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--gold-hairline)] bg-card/95 grain shadow-gold-deep backdrop-blur-md backdrop-saturate-150"
              onKeyDown={onKeyNav}
            >
              {/* Search input */}
              <div className="flex items-center gap-3 border-b border-gold/25 px-4 py-3.5">
                <Search className="h-5 w-5 shrink-0 text-gold drop-shadow-[0_0_6px_oklch(0.84_0.14_76/0.35)]" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setActive(0);
                  }}
                  placeholder="Search devices, brands, categories…"
                  className="flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  onClick={() => setOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-gold/30 text-muted-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Results */}
              <div className="max-h-[50vh] overflow-y-auto scroll-luxe p-2">
                {results.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                    <Search className="h-8 w-8 text-gold/30" />
                    <p className="text-sm text-muted-foreground">
                      No devices found for &ldquo;{q}&rdquo;
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="px-3 py-2 font-mono text-[0.55rem] uppercase tracking-[0.25em] tabular-nums text-gold/80">
                      {q ? `${results.length} results` : "Featured devices"}
                    </div>
                    {results.map((p, i) => {
                      const Icon =
                        CATEGORY_ICON[p.category] ?? Smartphone;
                      const isActive = i === active;
                      return (
                        <button
                          key={p.id}
                          onMouseEnter={() => setActive(i)}
                          onClick={() => {
                            setOpen(false);
                            onOpenProduct(p);
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-300 ${
                            isActive
                              ? "bg-gold/10 shadow-[inset_2px_0_0_0_var(--gold),0_0_18px_-8px_oklch(0.84_0.14_76/0.5)]"
                              : "hover:bg-gold/5"
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gold/25 bg-card/40">
                            {p.image ? (
                              <img
                                src={p.image}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Icon className="h-4 w-4 text-gold" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-foreground">
                              {highlight(p.name, q)}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              {p.brand && <span>{p.brand}</span>}
                              {p.subBrand && (
                                <>
                                  <span className="text-gold/40">·</span>
                                  <span>{p.subBrand}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-sm font-semibold tabular-nums text-gold">
                              {formatETB(p.price)}
                            </div>
                          </div>
                          {isActive && (
                            <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-gold/70" />
                          )}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>

              {/* Footer with shortcuts */}
              <div className="flex items-center justify-between border-t border-gold/25 px-4 py-2.5">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                    <ArrowUp className="h-3 w-3 text-gold/60" />
                    <ArrowDown className="h-3 w-3 text-gold/60" />
                    <span>navigate</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                    <CornerDownLeft className="h-3 w-3 text-gold/60" />
                    <span>open</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                  <kbd className="rounded border border-gold/25 bg-gold/5 px-1.5 py-0.5 font-mono text-gold/80">
                    esc
                  </kbd>
                  <span>to close</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
