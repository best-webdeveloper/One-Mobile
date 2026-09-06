"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Phone,
  Instagram,
  MapPin,
  Check,
  Star,
  Share2,
  ChevronLeft,
  ShoppingBag,
  ShieldCheck,
  Tag,
  Pencil,
  ZoomIn,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import type { Product } from "@/lib/types";
import { BRAND, formatETB } from "@/lib/brand";
import { imgUrl } from "@/lib/img";
import { useRecentStore } from "@/lib/recent-store";
import { useReviewStore } from "@/lib/review-store";
import { ProductReviews } from "@/components/hey/ProductReviews";
import { InlineProductEditor } from "@/components/hey/InlineProductEditor";
import { notifyProductSaved } from "@/lib/product-saved-bus";
import { toast } from "sonner";

/* The main phone used for the "Call to Buy" button — most-used / main sales line.
   This is the SITE-WIDE default. Individual products can override it via their
   own `phone` field (editable from the inline editor or the backend admin
   panel); see resolvePhone below. */
const PRIMARY_PHONE = "+251919733358";
const PRIMARY_PHONE_DISPLAY = "+251 91 973 3358";

/**
 * Resolve the effective phone number for a product.
 * - If the product has its own `phone` set, use that (normalised for the
 *   tel: link, and shown verbatim in the button label).
 * - Otherwise fall back to the site-wide default.
 */
function resolvePhone(product: Product): { href: string; display: string } {
  const raw = (product.phone ?? "").trim();
  if (!raw) return { href: `tel:${PRIMARY_PHONE}`, display: PRIMARY_PHONE_DISPLAY };
  // Build a clean tel: link — keep a leading + and digits only.
  const tel = raw.replace(/[^\d+]/g, "");
  return { href: `tel:${tel}`, display: raw };
}

/**
 * Resolve the effective WhatsApp-style quick-message link for a product.
 * ONE Mobile's fastest channels are phone and Instagram DM — we deep-link
 * to Instagram DM instead of Telegram (the store has no Telegram).
 */
function resolveTelegram(_product: Product): string {
  return "https://instagram.com/onemobileth";
}

/** Returns true when a product is essentially an image-only post:
 *  no description and no features (or features are just price lines). */
function isImageOnlyPost(product: Product): boolean {
  const desc = (product.description ?? "").trim();
  const feats = (product.features ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  // Heuristic: features that are only numbers/ETB are price echoes, not specs.
  const realFeatures = feats.filter(
    (f) => !/^[0-9,\s]+etb$/i.test(f) && !/^[0-9,\s]+$/.test(f)
  );
  return desc.length === 0 && realFeatures.length === 0;
}

export function ProductQuickView({
  product,
  onClose,
  onRefresh,
}: {
  product: Product | null;
  onClose: () => void;
  /**
   * Called after the inline editor saves a product. The parent
   * (GlobalUI / HomeClient) uses this to:
   *   1. Refetch the bootstrap payload so every home section reflects
   *      the edit (single source of truth).
   *   2. Bust the useAllProducts module-level cache so the browse
   *      overlay and command palette re-fetch on next open.
   *   3. Update wishlist / compare / recent stores in place so those
   *      panels show the new product fields without a re-fetch.
   */
  onRefresh?: (updated: Product) => void;
}) {
  const addRecent = useRecentStore((s) => s.add);
  const reviews = useReviewStore((s) => s.reviews);
  const [shared, setShared] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [liveProduct, setLiveProduct] = useState<Product | null>(product);
  const [imageZoomOpen, setImageZoomOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sync live product when the parent changes the active product
  useEffect(() => {
    setLiveProduct(product);
    setEditorOpen(false);
  }, [product]);

  const activeProduct = liveProduct ?? product;

  // Close the fullscreen image viewer when the product changes or the
  // quick view closes.
  useEffect(() => {
    setImageZoomOpen(false);
  }, [activeProduct?.id]);

  const productReviews = activeProduct
    ? reviews.filter((r) => r.productId === activeProduct.id)
    : [];
  const count = productReviews.length;
  const avg =
    count > 0
      ? Math.round(
          (productReviews.reduce((acc, r) => acc + r.rating, 0) / count) * 10
        ) / 10
      : 0;

  useEffect(() => {
    if (activeProduct) addRecent(activeProduct);
  }, [activeProduct, addRecent]);

  // Lock body scroll while open, restore on close
  useEffect(() => {
    if (!activeProduct) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeProduct]);

  // Reset scroll position when switching products
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeProduct?.id]);

  // Close on Escape
  useEffect(() => {
    if (!activeProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProduct, onClose]);

  if (!activeProduct) return null;

  const features = (activeProduct.features ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const imageOnly = isImageOnlyPost(activeProduct);
  const hasDiscount =
    activeProduct.oldPrice && activeProduct.oldPrice > activeProduct.price;
  const soldOut = !activeProduct.inStock;

  const handleShare = async () => {
    const shareData = {
      title: `${activeProduct.name} — ONE Mobile`,
      text: `Check out the ${activeProduct.name} at ONE Mobile. ${formatETB(
        activeProduct.price
      )}`,
      url: typeof window !== "undefined" ? window.location.href : "",
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      throw new Error("Web Share unsupported");
    } catch {
      /* Unsupported, dismissed or failed — copy the link instead. */
      try {
        await navigator.clipboard.writeText(shareData.url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
        toast("Link copied — share it anywhere.");
      } catch {
        toast("Couldn't share. Copy the link from the address bar.");
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
      >
        {/* ambient gold pool — warms the scrim without hurting legibility */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_0%,oklch(0.84_0.14_76/0.1),transparent_72%)]" />
      </div>

      {/* Sheet — premium bottom sheet on mobile (92vh, rounded top, drag
          handle), centered 2-column card on desktop. */}
      <motion.div
        initial={{ y: "100%", opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.6 }}
        transition={{ type: "spring", damping: 30, stiffness: 260 }}
        className="relative z-10 flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-3xl border border-[var(--gold-hairline)] surface-obsidian grain shadow-[0_1px_0_0_oklch(1_0_0/0.05)_inset,0_36px_90px_-24px_oklch(0_0_0/0.8),0_24px_70px_-28px_oklch(0.84_0.14_76/0.35)] sm:max-h-[90vh] sm:max-w-5xl sm:flex-row sm:flex-wrap sm:rounded-3xl"
      >
        {/* top gold catch-light — engraved edge across the sheet rim */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 divider-gold" />
        {/* Drag handle — mobile only, visual cue that this is a sheet */}
        <div className="flex shrink-0 justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-gold/45" />
        </div>
        {/* Top action bar — sticky at top of sheet */}
        <div className="absolute right-3 top-3 z-30 flex items-center gap-2">
          <button
            onClick={handleShare}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-card/80 text-champagne backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_0_18px_-4px_oklch(0.84_0.14_76/0.55)]"
            aria-label="Share product"
            title="Share"
          >
            {shared ? (
              <Check className="h-4 w-4 text-[oklch(0.7_0.15_150)]" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-card/80 text-champagne backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:bg-gold/10 hover:text-gold-bright hover:shadow-[0_0_18px_-4px_oklch(0.84_0.14_76/0.55)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Hidden edit ("E") button — top-left corner, subtle.
            Activates the inline editor with password protection. */}
        <button
          onClick={() => setEditorOpen(true)}
          className="absolute left-3 top-3 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-gold/30 bg-card/80 text-gold/80 backdrop-blur-md opacity-60 transition-all duration-300 hover:opacity-100 hover:border-gold/60 hover:bg-gold hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_4px_16px_-6px_oklch(0.84_0.14_76/0.7)]"
          aria-label="Edit this product"
          title="Edit"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>

        {/* === LEFT: Hero image (desktop) / top (mobile) ===
            On mobile it's a 16/10 banner — shorter so more content fits
            without scrolling. On desktop it fills the left 45%. */}
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden sm:aspect-auto sm:h-full sm:w-[45%]">
          {activeProduct.image ? (
            <img
              src={imgUrl(activeProduct.image)}
              alt={activeProduct.name}
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
              <ShoppingBag className="h-12 w-12 opacity-30" />
            </div>
          )}
          {/* gradient legibility scrim */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 sm:bg-gradient-to-r" />
          {/* jewelry-case inner ring — catch-light along the image rim */}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_oklch(0.84_0.14_76/0.16),inset_0_1px_0_oklch(0.95_0.04_90/0.18)]" />

          {/* vertical hallmark — engraved case label (desktop) */}
          <div className="pointer-events-none absolute bottom-5 right-1 hidden select-none sm:block">
            <span className="font-mono text-[0.5rem] uppercase tracking-[0.35em] text-champagne/70 [writing-mode:vertical-rl]">
              ONE Mobile · 100% Trusted
            </span>
          </div>

          {/* category chip */}
          <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-gold/30 bg-card/80 px-2.5 py-1 font-mono text-[0.55rem] uppercase tracking-widest text-champagne backdrop-blur-sm">
              {activeProduct.subBrand ?? activeProduct.category}
            </span>
            {activeProduct.brand && (
              <span className="rounded-full border border-gold/20 bg-card/80 px-2.5 py-1 font-mono text-[0.5rem] uppercase tracking-widest text-foreground/80 backdrop-blur-sm">
                {activeProduct.brand}
              </span>
            )}
          </div>

          {/* SOLD stamp */}
          {soldOut && (
            <div className="absolute right-4 top-16 -rotate-12 rounded-md border-2 border-[oklch(0.62_0.22_25)] bg-[oklch(0.62_0.22_25)]/15 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[oklch(0.7_0.2_25)] backdrop-blur-sm sm:top-4">
              Sold Out
            </div>
          )}

          {/* View Picture — small gold-glass button overlaid on the product
              image. Opens a fullscreen viewer so the customer can see the
              full-resolution image (zoom/pan supported on desktop via
              scroll). Only renders when there is actually an image. */}
          {activeProduct.image && (
            <button
              type="button"
              onClick={() => setImageZoomOpen(true)}
              className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 rounded-full border border-gold/40 bg-card/75 px-3 py-1.5 text-xs font-semibold text-gold-bright backdrop-blur-md transition-all duration-300 hover:scale-[1.04] hover:border-gold hover:bg-gold hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_4px_18px_-6px_oklch(0.84_0.14_76/0.7)] active:scale-95"
              aria-label="View the full product picture"
              title="View picture"
            >
              <ZoomIn className="h-3.5 w-3.5" />
              View Picture
            </button>
          )}
        </div>

        {/* === RIGHT: Body content (scrollable if long) ===
            On desktop this is the right 55% of the modal, with its own
            vertical scroll if the description/features/reviews are long.
            On mobile it's the full-width content below the image.
            Max-height on desktop accounts for the CTA bar (~80px) so the
            CTA stays visible at the bottom. */}
        <div
          ref={scrollRef}
          className="flex flex-1 flex-col overflow-y-auto overscroll-contain scroll-luxe sm:max-h-[calc(90vh-80px)]"
        >
          <div className="px-4 pb-6 pt-4 sm:px-8 sm:pb-8 sm:pt-6">
            {/* Title + stock + rating */}
            <div className="mb-2">
              <div className="mb-1 flex items-center gap-2">
                {soldOut ? (
                  <span className="flex items-center gap-1 text-[0.5rem] uppercase tracking-widest text-[oklch(0.7_0.2_25)]">
                    <span className="h-1 w-1 rounded-full bg-[oklch(0.62_0.22_25)]" />
                    Sold Out
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[0.5rem] uppercase tracking-widest text-[oklch(0.7_0.15_150)]">
                    <Check className="h-2.5 w-2.5" /> In stock
                  </span>
                )}
                <span className="text-[0.5rem] text-muted-foreground">·</span>
                <span className="flex items-center gap-1 text-[0.5rem] uppercase tracking-widest text-gold">
                  <ShieldCheck className="h-2.5 w-2.5" /> Warranty
                </span>
              </div>
              <h2 className="font-display text-lg font-medium leading-tight text-foreground sm:text-3xl">
                {activeProduct.name}
              </h2>
              {count > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= Math.round(avg)
                            ? "fill-gold text-gold"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {avg} · {count} review{count > 1 ? "s" : ""}
                  </span>
                </div>
              )}
            </div>

            {/* Price block */}
            <div className="mb-3 flex flex-wrap items-baseline gap-2 rounded-xl border border-gold/25 bg-gold/[0.05] px-3 py-2 shadow-[inset_0_1px_0_0_oklch(0.95_0.04_90/0.1)] sm:mb-5 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3">
              <Tag className="h-3.5 w-3.5 text-gold/70 sm:h-4 sm:w-4" />
              <span className="font-display text-lg font-semibold tabular-nums text-champagne sm:text-3xl">
                {formatETB(activeProduct.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-muted-foreground line-through decoration-[oklch(0.62_0.22_25)]/60">
                  {formatETB(activeProduct.oldPrice!)}
                </span>
              )}
              {hasDiscount && (
                <span className="ml-auto rounded-full bg-[oklch(0.62_0.22_25)] px-2 py-0.5 font-mono text-[0.6rem] font-bold text-white">
                  -
                  {Math.round(
                    ((activeProduct.oldPrice! - activeProduct.price) /
                      activeProduct.oldPrice!) *
                      100
                  )}
                  %
                </span>
              )}
            </div>

            {/* === IMAGE-ONLY FALLBACK === */}
            {imageOnly ? (
              <div className="mb-6 rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/[0.07] to-transparent p-5 text-center">
                <p className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-champagne/80">
                  Image Post
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground/80">
                  Full description coming soon. Tap below to talk to our team
                  and get the latest details, pricing and availability.
                </p>
              </div>
            ) : (
              <>
                {/* Description */}
                {activeProduct.description && (
                  <div className="mb-3 sm:mb-6">
                    <h3 className="mb-1.5 font-mono text-[0.5rem] uppercase tracking-widest text-gold/90 sm:mb-2 sm:text-[0.6rem]">
                      Description
                    </h3>
                    <p className="whitespace-pre-line text-pretty text-xs leading-relaxed text-foreground/85 sm:text-base">
                      {activeProduct.description}
                    </p>
                  </div>
                )}

                {/* Features grid */}
                {features.length > 0 && (
                  <div className="mb-3 sm:mb-6">
                    <h3 className="mb-2 font-mono text-[0.5rem] uppercase tracking-widest text-gold/90 sm:mb-3 sm:text-[0.6rem]">
                      Highlights
                    </h3>
                    <ul className="grid grid-cols-1 gap-2">
                      {features.map((f, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 rounded-xl border border-gold/15 bg-card/40 px-3 py-2.5 text-sm text-foreground/90 transition-colors duration-300 hover:border-gold/35 hover:bg-card/70"
                        >
                          <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold shadow-[0_0_6px_oklch(0.84_0.14_76/0.6)]" />
                          <span className="leading-snug">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Quick specs row */}
                <div className="mb-6 grid grid-cols-2 gap-2">
                  {[
                    ["Condition", activeProduct.category],
                    ["Brand", activeProduct.brand ?? "—"],
                    ["Sub-brand", activeProduct.subBrand ?? "—"],
                    [
                      "Stock",
                      soldOut ? "Sold out" : "Available",
                    ],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-gold/15 bg-gold/[0.03] px-3 py-2 transition-colors duration-300 hover:border-gold/35"
                    >
                      <div className="font-mono text-[0.5rem] uppercase tracking-widest text-gold/75">
                        {label}
                      </div>
                      <div className="mt-0.5 truncate text-sm text-foreground">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Customer reviews */}
            <ProductReviews product={activeProduct} />
          </div>
        </div>

        {/* === STICKY CTA BAR — always visible at the bottom of the sheet.
            On desktop (flex-row parent), this spans the full width below
            both the image and content columns. On mobile it's at the
            bottom of the single-column sheet. === */}
        <div className="relative shrink-0 bg-card/80 px-4 py-3 backdrop-blur-xl sm:w-full sm:px-6">
          {/* engraved gold hairline with specular center */}
          <div className="pointer-events-none absolute inset-x-0 top-0 divider-gold" />
          <div className="flex items-center gap-2">
            <a
              href={resolvePhone(activeProduct).href}
              className="btn-gold group flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold"
            >
              <span className="relative z-10 flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <span className="flex flex-col items-start leading-tight">
                  <span className="text-[0.55rem] font-mono uppercase tracking-widest opacity-80">
                    Call to Buy
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {resolvePhone(activeProduct).display}
                  </span>
                </span>
              </span>
              {/* specular sweep — the engraved-gold signature */}
              <span className="absolute inset-0 animate-shimmer" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={handleShare}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold backdrop-blur-sm transition-all duration-300 hover:border-gold/60 hover:bg-gold/20 hover:shadow-[0_0_18px_-4px_oklch(0.84_0.14_76/0.5)] active:scale-95"
              aria-label="Share product"
              title="Share"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <a
              href={resolveTelegram(activeProduct)}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram DM"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold transition-all duration-300 hover:border-gold/60 hover:bg-gold/20 hover:shadow-[0_0_18px_-4px_oklch(0.84_0.14_76/0.5)]"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="#contact"
              onClick={onClose}
              aria-label="Visit store"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/25 text-foreground transition-all duration-300 hover:border-gold/50 hover:bg-gold/[0.08] hover:text-champagne"
            >
              <MapPin className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Inline editor (hidden by default, opens when "E" pressed) */}
        <InlineProductEditor
          product={activeProduct}
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          onSaved={(updated) => {
            // 1. Update LOCAL state so this open quick view reflects
            //    the edit immediately (no flicker).
            setLiveProduct(updated);
            // 2. Notify the rest of the app — patches the central
            //    useAllProducts cache + wishlist/compare/recent stores
            //    + emits a "hey-product-saved" window event that
            //    HomeClient listens for to refetch bootstrap & hero
            //    products (single source of truth).
            //    This means EVERY copy of the product (Hero flanking
            //    cards, ProductsSection, CategoryExplorer, browse
            //    overlay, command palette, wishlist panel, compare
            //    bar, recently-viewed) reflects the edit.
            notifyProductSaved(updated);
            // 3. Also call the parent's onRefresh prop as a fallback
            //    (in case the parent wants to do its own additional
            //    refresh work — e.g. LiveEditOverlay).
            onRefresh?.(updated);
          }}
        />

        {/* Fullscreen image viewer — opened by the small gold-glass
            "View Picture" button overlaid on the product image. Shows
            the full-resolution image so customers can read fine print,
            see texture, etc. Sits above the quick view (z-[120]). */}
        <AnimatePresence>
          {imageZoomOpen && activeProduct.image && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 backdrop-blur-md p-3 sm:p-6"
              onClick={() => setImageZoomOpen(false)}
            >
              <button
                type="button"
                onClick={() => setImageZoomOpen(false)}
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold-bright backdrop-blur-md transition-colors hover:bg-gold/25"
                aria-label="Close full image view"
              >
                <X className="h-5 w-5" />
              </button>
              <motion.img
                key={activeProduct.image}
                src={imgUrl(activeProduct.image)}
                alt={activeProduct.name}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: "spring", damping: 26, stiffness: 240 }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-full max-w-full rounded-lg object-contain shadow-[0_0_0_1px_oklch(0.84_0.14_76/0.35),0_30px_90px_-20px_oklch(0_0_0/0.9)]"
              />
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-gold/30 bg-black/60 px-3 py-1 font-mono text-[0.55rem] uppercase tracking-widest text-champagne/90 backdrop-blur-sm">
                {activeProduct.name}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
