"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Search, Heart, Phone } from "lucide-react";
import { BRAND, NAV_LINKS } from "@/lib/brand";
import { useWishlistStore } from "@/lib/wishlist-store";
import { ThemeToggle } from "@/components/hey/ThemeToggle";
import { LanguageToggle } from "@/components/hey/LanguageToggle";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  const wishlistCount = useWishlistStore((s) => s.items.length);
  const setWishlistOpen = useWishlistStore((s) => s.setOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track active section via IntersectionObserver for nav highlighting
  useEffect(() => {
    const sections = NAV_LINKS.map((l) =>
      document.querySelector(l.href)
    ).filter(Boolean) as Element[];

    if (sections.length === 0 || typeof IntersectionObserver === "undefined")
      return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(`#${entry.target.id}`);
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  function openSearch() {
    // Dispatch Cmd+K to open the CommandPalette
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", metaKey: true })
    );
  }

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50"
    >
      <div
        className={`relative transition-all duration-500 ${
          scrolled
            ? "bg-background/75 shadow-luxe backdrop-blur-xl backdrop-saturate-[1.8]"
            : "bg-transparent"
        }`}
      >
        {/* Warm top-light wash — engraved glass sheen when scrolled */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: scrolled ? 1 : 0,
            background:
              "linear-gradient(180deg, oklch(0.84 0.14 84 / 0.09) 0%, transparent 65%)",
          }}
        />
        {/* Bottom gold hairline — champagne specular center */}
        <div
          aria-hidden
          className="divider-gold pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-500"
          style={{ opacity: scrolled ? 1 : 0 }}
        />
        <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          {/* Logo lockup — shrink-0 + nowrap keep "ONE Mobile" on ONE line on phones */}
          <a href="#top" className="group relative flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Faint champagne glow behind the logo */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-0 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full opacity-60 blur-md transition-opacity duration-500 group-hover:opacity-100"
              style={{ background: "oklch(0.93 0.02 78 / 0.22)" }}
            />
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-gold/50 shadow-[0_0_14px_-4px_oklch(0.84_0.14_76/0.4)] transition-shadow duration-500 group-hover:shadow-[0_0_20px_-2px_oklch(0.84_0.14_76/0.6)] sm:h-10 sm:w-10">
              <img
                src={BRAND.logo}
                alt="ONE Mobile"
                className="h-full w-full object-contain p-0.5 transition-transform duration-500 group-hover:scale-110"
              />
            </div>
            <div className="leading-tight">
              <div className="whitespace-nowrap font-display text-[0.95rem] font-semibold tracking-tight text-gold-gradient sm:text-base">
                ONE Mobile
              </div>
              <div className="whitespace-nowrap font-mono text-[0.55rem] uppercase tracking-[0.2em] sm:tracking-[0.25em]">
                <span style={{ color: "var(--gold-bright)" }}>100%</span>{" "}
                <span className="text-jewel-emerald">Trusted</span>
              </div>
            </div>
          </a>

          {/* Desktop links */}
          <div className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((l) => {
              const isActive = activeSection === l.href;
              return (
                <a
                  key={l.href}
                  href={l.href}
                  className={`group relative text-sm font-medium transition-colors ${
                    isActive
                      ? "-mx-3 rounded-full bg-gradient-to-b from-gold-bright via-gold to-amber px-3 py-1 text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
                      : "text-muted-foreground hover:text-gold"
                  }`}
                >
                  {l.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-px bg-gradient-to-r from-gold/60 via-gold-bright to-gold/60 shadow-[0_0_8px_oklch(0.92_0.08_84/0.5)] transition-all duration-300 ${
                      isActive ? "w-0" : "w-0 group-hover:w-full"
                    }`}
                  />
                </a>
              );
            })}
          </div>

          {/* CTA + mobile actions */}
          <div className="flex items-center gap-2">
            <a
              href={`tel:${BRAND.phone.replace(/\s/g, "")}`}
              className="btn-gold hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold sm:flex"
            >
              <Phone className="h-3.5 w-3.5" />
              {BRAND.phone}
            </a>

            {/* Search button — visible on mobile, sits next to hamburger.
                On desktop, ⌘K is enough; hide to keep the bar clean. */}
            <button
              onClick={openSearch}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-foreground transition-[color,background-color,border-color,box-shadow] hover:border-gold/60 hover:bg-gold/10 hover:text-gold hover:shadow-[0_0_16px_-4px_oklch(0.84_0.14_76/0.45)] sm:h-10 sm:w-10 lg:hidden"
              aria-label="Search"
              title="Search (⌘K)"
            >
              <Search className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>

            {/* Theme toggle — sun/moon button, switches dark/light mode. */}
            <ThemeToggle />

            {/* Language toggle — Google Translate dropdown */}
            <LanguageToggle />

            {/* Hamburger */}
            <button
              onClick={() => setOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-foreground transition-[color,background-color,border-color,box-shadow] hover:border-gold/60 hover:bg-gold/10 hover:text-gold hover:shadow-[0_0_16px_-4px_oklch(0.84_0.14_76/0.45)] sm:h-10 sm:w-10 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 220 }}
              className="surface-obsidian grain absolute right-0 top-0 h-full w-[82%] max-w-sm"
            >
              {/* Gradient obsidian wash — warm gold light from the top edge */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(168deg, oklch(0.84 0.14 84 / 0.09) 0%, transparent 32%, oklch(0.63 0.14 340 / 0.07) 100%)",
                }}
              />
              {/* Left gold hairline edge — vertical champagne specular */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-px"
                style={{
                  background:
                    "linear-gradient(180deg, transparent, oklch(0.84 0.14 84 / 0.55) 28%, oklch(0.92 0.08 84 / 0.85) 50%, oklch(0.84 0.14 84 / 0.55) 72%, transparent)",
                }}
              />
              <div className="relative flex items-center justify-between border-b border-gold/15 p-5">
                <span className="font-display text-lg text-foreground">Menu</span>
                <button
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-foreground transition-[color,background-color,border-color,box-shadow] hover:border-gold/60 hover:bg-gold/10 hover:text-gold hover:shadow-[0_0_16px_-4px_oklch(0.84_0.14_76/0.45)]"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Quick actions row — wishlist + chat + font size.
                  Search lives outside the drawer (next to the hamburger) so
                  users can tap it without opening the menu first. */}
              <div className="relative grid grid-cols-1 gap-2 border-b border-gold/15 p-4">
                <DrawerAction
                  icon={<Heart className="h-4 w-4" />}
                  label="Wishlist"
                  badge={wishlistCount}
                  onClick={() => {
                    setWishlistOpen(true);
                    setOpen(false);
                  }}
                />
              </div>

              {/* Nav links */}
              <div className="relative flex flex-col p-5">
                {NAV_LINKS.map((l, i) => {
                  const isActive = activeSection === l.href;
                  return (
                    <motion.a
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + i * 0.06 }}
                      className={`flex items-center justify-between border-b border-gold/15 py-4 text-lg font-display transition-colors ${
                        isActive
                          ? "-mx-4 rounded-xl bg-gradient-to-r from-gold-bright via-gold to-amber px-4 text-[oklch(0.14_0.02_55)] shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.55)]"
                          : "text-foreground hover:text-gold"
                      }`}
                    >
                      {l.label}
                      <span
                        className={`font-mono text-xs ${
                          isActive ? "text-[oklch(0.18_0.03_55/0.85)]" : "text-gold/50"
                        }`}
                      >
                        0{i + 1}
                      </span>
                    </motion.a>
                  );
                })}
                <a
                  href={`tel:${BRAND.phone.replace(/\s/g, "")}`}
                  className="btn-gold mt-6 flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  <Phone className="h-4 w-4" />
                  Call {BRAND.phone}
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function DrawerAction({
  icon,
  label,
  onClick,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-center gap-1.5 rounded-2xl border border-gold/30 bg-card/40 px-3 py-3 text-foreground transition-[color,background-color,border-color,box-shadow] hover:border-gold/60 hover:bg-gold/10 hover:shadow-[0_0_18px_-6px_oklch(0.84_0.14_76/0.5)]"
    >
      <span className="text-gold">{icon}</span>
      <span className="text-[0.6rem] font-medium tracking-wide text-muted-foreground">
        {label}
      </span>
      {badge != null && badge > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[oklch(0.62_0.22_25)] px-1 text-[0.55rem] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}
