"use client";


/* ── Trusted Brands marquee — the brands ONE Mobile carries ── */

const BRANDS_LIST = [
  "Apple",
  "Samsung",
  "Sony",
  "PlayStation",
  "iPhone",
  "Galaxy",
  "Pro Max",
  "Ultra",
];

export function TrustedBrands() {
  return (
    <section className="relative isolate overflow-hidden border-y border-border py-14" data-tone="brands">
      {/* ambient gold radiance behind the wordmarks */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-72 w-full max-w-3xl aura-gold animate-glow-breathe" />
      </div>
      <div className="mx-auto mb-8 max-w-7xl px-5 sm:px-8">
        <div className="flex items-center justify-center gap-4">
          <span className="divider-gold w-10 sm:w-20" />
          <span className="eyebrow-luxe text-center">
            iPhone · Samsung · Accessories · 100% Trusted
          </span>
          <span className="divider-gold w-10 sm:w-20" />
        </div>
      </div>
      <div className="group relative">
        <div className="absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent sm:w-40" />
        <div className="absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent sm:w-40" />
        <div className="flex w-max items-center gap-12 animate-marquee-x-slow group-hover:[animation-play-state:paused]">
          {[...BRANDS_LIST, ...BRANDS_LIST].map((b, i) => (
            <div key={`${b}-${i}`} className="flex items-center gap-12">
              <span className="rounded-xl border border-border bg-card/40 px-6 py-2.5 font-display text-2xl tracking-tight text-muted-foreground/85 backdrop-blur-sm transition-[transform,border-color,background-color,box-shadow,color] duration-500 hover:-translate-y-0.5 hover:border-gold/40 hover:bg-gold/[0.06] hover:text-champagne hover:shadow-[0_14px_40px_-14px_oklch(0.78_0.15_70/0.55)] sm:text-3xl">
                {b}
              </span>
              {/* gold diamond separator */}
              <span className="h-1.5 w-1.5 rotate-45 bg-gradient-to-br from-gold-bright to-copper shadow-[0_0_8px_oklch(0.84_0.14_76/0.55)]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
