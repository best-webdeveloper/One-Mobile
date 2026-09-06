"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, GitCompare, ArrowRight } from "lucide-react";
import { useCompareStore, MAX_COMPARE } from "@/lib/compare-store";
import { formatETB } from "@/lib/brand";

/** Floating bottom bar showing selected products + compare button. */
export function CompareBar() {
  const { items, remove, setOpen, clear } = useCompareStore();

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 280 }}
          className="fixed inset-x-4 bottom-4 z-[82] mx-auto max-w-3xl sm:inset-x-8"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-[var(--gold-hairline)] bg-background/90 p-3 shadow-gold-deep backdrop-blur-xl backdrop-saturate-150">
            {/* count */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
              <GitCompare className="h-5 w-5" />
            </div>

            {/* selected product thumbs */}
            <div className="flex flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
              {items.map((p) => (
                <div
                  key={p.id}
                  className="group/thumb relative flex shrink-0 items-center gap-2 rounded-xl border border-gold/25 bg-card/60 py-1 pl-1 pr-2 transition-colors duration-300 hover:border-gold/50"
                >
                  <div className="h-8 w-8 overflow-hidden rounded-lg">
                    {p.image && (
                      <img
                        src={p.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <span className="max-w-[100px] truncate text-xs text-foreground">
                    {p.name}
                  </span>
                  <button
                    onClick={() => remove(p.id)}
                    className="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-gold/10 hover:text-gold"
                    aria-label={`Remove ${p.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {/* empty slots */}
              {Array.from({ length: MAX_COMPARE - items.length }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="flex h-10 shrink-0 items-center rounded-xl border border-dashed border-gold/25 px-3 font-mono text-[0.55rem] uppercase tracking-widest text-gold/50"
                >
                  Empty
                </div>
              ))}
            </div>

            {/* actions */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={clear}
                className="hidden rounded-full border border-gold/25 px-3 py-2 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground transition-colors hover:border-gold/50 hover:text-gold sm:block"
              >
                Clear
              </button>
              <button
                onClick={() => setOpen(true)}
                disabled={items.length < 2}
                className="btn-gold group flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:transform-none"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Compare
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/20 text-xs">
                    {items.length}
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span
                  aria-hidden
                  className="absolute inset-0 animate-shimmer motion-reduce:animate-none"
                />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Full-screen comparison overlay — side-by-side spec table. */
export function CompareOverlay() {
  const { items, isOpen, setOpen, remove, clear } = useCompareStore();

  // spec rows to compare
  const specRows: {
    label: string;
    get: (p: (typeof items)[0]) => React.ReactNode;
  }[] = [
    {
      label: "Price",
      get: (p) => (
        <span className="font-semibold tabular-nums text-gold">{formatETB(p.price)}</span>
      ),
    },
    {
      label: "Old Price",
      get: (p) =>
        p.oldPrice ? (
          <span className="text-muted-foreground line-through">
            {formatETB(p.oldPrice)}
          </span>
        ) : (
          <span className="text-muted-foreground/40">—</span>
        ),
    },
    {
      label: "Brand",
      get: (p) => p.brand ?? "—",
    },
    {
      label: "Sub-Brand",
      get: (p) => p.subBrand ?? "—",
    },
    {
      label: "Category",
      get: (p) => (
        <span className="font-mono text-xs uppercase tracking-wider text-gold">
          {p.category}
        </span>
      ),
    },
    {
      label: "In Stock",
      get: (p) =>
        p.inStock ? (
          <span className="text-[oklch(0.7_0.15_150)]">✓ Available</span>
        ) : (
          <span className="text-[oklch(0.62_0.22_25)]">Out of stock</span>
        ),
    },
    {
      label: "Description",
      get: (p) => (
        <span className="text-sm leading-relaxed text-muted-foreground">
          {p.description ?? "—"}
        </span>
      ),
    },
    {
      label: "Key Features",
      get: (p) => {
        const features = p.features?.split("\n").filter(Boolean) ?? [];
        if (!features.length)
          return <span className="text-muted-foreground/40">—</span>;
        return (
          <ul className="flex flex-col gap-1">
            {features.map((f, i) => (
              <li
                key={i}
                className="flex items-start gap-1.5 text-xs text-foreground/80"
              >
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold shadow-[0_0_6px_oklch(0.84_0.14_76/0.55)]" />
                {f}
              </li>
            ))}
          </ul>
        );
      },
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85]"
        >
          <div
            className="absolute inset-0 bg-black/85 backdrop-blur-xl"
            onClick={() => setOpen(false)}
          />
          {/* ambient gold pool over the scrim — jewelry-case light */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_0%,oklch(0.84_0.14_76/0.08),transparent_70%)]"
          />
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 240 }}
            className="relative z-10 flex h-full flex-col surface-obsidian grain"
          >
            {/* header */}
            <div className="relative flex items-center justify-between border-b border-gold/25 px-5 py-4 sm:px-8">
              {/* gold header rule */}
              <div aria-hidden className="divider-gold absolute inset-x-0 bottom-0" />
              <div className="flex items-center gap-3">
                <GitCompare className="h-5 w-5 text-gold drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.4)]" />
                <div>
                  <h3 className="font-display text-lg text-foreground">
                    Product Comparison
                  </h3>
                  <p className="font-mono text-[0.6rem] uppercase tracking-[0.25em] tabular-nums text-gold/80">
                    {items.length} of {MAX_COMPARE} devices
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={clear}
                  className="hidden rounded-full border border-gold/25 px-3 py-2 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground transition-colors hover:border-gold/50 hover:text-gold sm:block"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-card/80 text-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold hover:shadow-[0_0_18px_-6px_oklch(0.84_0.14_76/0.5)]"
                  aria-label="Close comparison"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* comparison grid */}
            <div className="flex-1 overflow-auto scroll-luxe p-5 sm:p-8">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/35 bg-gold/10 shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.45)]">
                    <GitCompare className="h-7 w-7 text-gold-bright" />
                  </div>
                  <p className="text-foreground">No products to compare yet.</p>
                  <button
                    onClick={() => setOpen(false)}
                    className="text-sm text-gold underline-offset-4 transition-colors hover:text-gold-bright hover:underline"
                  >
                    Browse products
                  </button>
                </div>
              ) : (
                <div
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns: `minmax(120px, 160px) repeat(${items.length}, minmax(220px, 1fr))`,
                  }}
                >
                  {/* header row: empty cell + product cards */}
                  <div />
                  {items.map((p) => (
                    <div
                      key={p.id}
                      className="relative overflow-hidden rounded-2xl border border-gold/20 bg-card/70"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden">
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <button
                          onClick={() => remove(p.id)}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--gold-hairline)] bg-card/80 text-foreground backdrop-blur-sm transition-colors hover:bg-[oklch(0.62_0.22_25)] hover:text-white"
                          aria-label={`Remove ${p.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="p-3">
                        <div className="font-mono text-[0.55rem] uppercase tracking-widest text-gold/75">
                          {p.brand}
                        </div>
                        <h4 className="font-display text-base leading-tight text-foreground">
                          {p.name}
                        </h4>
                      </div>
                    </div>
                  ))}

                  {/* spec rows */}
                  {specRows.map((row, ri) => (
                    <div
                      key={row.label}
                      className="contents"
                    >
                      <div
                        className={`flex items-center py-3 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground ${
                          ri % 2 === 0 ? "" : "border-t border-gold/15"
                        }`}
                      >
                        {row.label}
                      </div>
                      {items.map((p) => (
                        <div
                          key={p.id + ri}
                          className={`py-3 text-sm text-foreground/90 ${
                            ri % 2 === 0 ? "" : "border-t border-gold/15"
                          }`}
                        >
                          {row.get(p)}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
