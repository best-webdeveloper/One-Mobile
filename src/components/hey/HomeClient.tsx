"use client";

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { Nav } from "@/components/hey/sections/Nav";
import { Starlight } from "@/components/hey/Starlight";
import { Hero } from "@/components/hey/sections/Hero";
import { DiagonalImageFlow } from "@/components/hey/sections/DiagonalImageFlow";
import { OffersBadge } from "@/components/hey/sections/OffersBadge";
import { ScrollHeadline } from "@/components/hey/sections/ScrollHeadline";
import { SubBrandsShowcase } from "@/components/hey/sections/SubBrandsShowcase";
import { StatsCounter } from "@/components/hey/sections/StatsCounter";
import { CategoryExplorer } from "@/components/hey/sections/CategoryExplorer";
import { ProductsSection } from "@/components/hey/sections/ProductsSection";
import { PriceTicker } from "@/components/hey/sections/PriceTicker";
import { GlobalUI } from "@/components/hey/GlobalUI";
import { MobileAppShell } from "@/components/hey/MobileAppShell";
import { Footer } from "@/components/hey/sections/Footer";
import { AdminPanel } from "@/components/hey/AdminPanel";
import { ProductQuickView } from "@/components/hey/ProductQuickView";
// Live Edit overlay — hidden triple-tap → password → inline edit anything.
// Self-contained; does not modify the existing site until activated.
import { LiveEditOverlay } from "@/components/hey/LiveEditOverlay";
import type {
  Product,
  Video,
  GalleryImage,
  InfoCard,
  Timeline,
  Offer,
  Branch,
  SubBrand,
  Faq,
  Testimonial,
} from "@/lib/types";
import { subscribeToProductSaved } from "@/lib/product-saved-bus";

type Data = {
  products: Product[];
  videos: Video[];
  gallery: GalleryImage[];
  infoCards: InfoCard[];
  timeline: Timeline[];
  offers: Offer[];
  branches: Branch[];
  subBrands: SubBrand[];
  faqs: Faq[];
  testimonials: Testimonial[];
};

/** Empty-data placeholder. Lets us render the page shell IMMEDIATELY —
 *  Nav, Hero, scroll cue, footer — without waiting for the API. Sections
 *  that need data simply render an empty state until `data` arrives. */
const EMPTY_DATA: Data = {
  products: [],
  videos: [],
  gallery: [],
  infoCards: [],
  timeline: [],
  offers: [],
  branches: [],
  subBrands: [],
  faqs: [],
  testimonials: [],
};

export function HomeClient() {
  // Start with EMPTY_DATA so the hero/nav render instantly. We swap in
  // real data as soon as the bootstrap endpoint responds.
  const [data, setData] = useState<Data>(EMPTY_DATA);
  const [loaded, setLoaded] = useState(false);

  // ── Hero flanking cards: load FIRST ────────────────────────────────
  // The Hero shows two premium product cards on initial paint. They
  // shouldn't have to wait for the full bootstrap (which carries ~60+
  // products WITH all text fields = ~1.4 MB JSON). The
  // /api/hero-products endpoint returns just ~12 products * minimal
  // fields, so the Hero can render its cards almost instantly.
  const [heroProducts, setHeroProducts] = useState<Product[]>([]);

  const fetchHeroProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/hero-products", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const json = (await res.json()) as { items?: Product[] };
      setHeroProducts(json.items ?? []);
    } catch {
      // Non-fatal — Hero falls back to bootstrap products.
    }
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`bootstrap ${res.status}`);
      const json = (await res.json()) as Partial<Data>;
      setData({
        products: json.products ?? [],
        videos: json.videos ?? [],
        gallery: json.gallery ?? [],
        infoCards: json.infoCards ?? [],
        timeline: json.timeline ?? [],
        offers: json.offers ?? [],
        branches: json.branches ?? [],
        subBrands: json.subBrands ?? [],
        faqs: json.faqs ?? [],
        testimonials: json.testimonials ?? [],
      });
    } catch {
      // Network / server error — keep the empty data so the shell still
      // renders, but flag as loaded so below-fold sections stop spinning.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    // Fire BOTH fetches in parallel. The hero-products one is small
    // (~12 products, minimal fields) so it resolves much faster and the
    // Hero flanking cards render ASAP. The bootstrap one feeds the rest
    // of the page (ProductsSection, CategoryExplorer, etc.).
    fetchHeroProducts();
    fetchBootstrap();
  }, [fetchHeroProducts, fetchBootstrap]);

  // ── Single source of truth: handle a product save ──────────────────
  // The bus (notifyProductSaved in src/lib/product-saved-bus.ts) is
  // called by EVERY ProductQuickView instance (Hero, MobileAppShell,
  // CategoryExplorer, YouMightLike, ProductsSection, RecentlyViewed,
  // GlobalUI) when its InlineProductEditor saves. The bus patches:
  //   - useAllProducts module-level cache (browse overlay, command
  //     palette)
  //   - wishlist / compare / recently-viewed Zustand stores
  // Then it emits a "hey-product-saved" window event.
  //
  // HomeClient subscribes to that event (below) and patches:
  //   - The central `data.products` array (used by every home section
  //     — Hero, ProductsSection, CategoryExplorer, etc.)
  //   - The hero-products state (Hero flanking cards)
  //   - heroActive (if the edited product is the one open in the Hero
  //     quick view)
  //   - Then refetches /api/bootstrap + /api/hero-products in the
  //     background to pick up any field we might have missed.
  //
  // The result: ONE product edit propagates EVERYWHERE automatically.
  // No section ever holds a stale copy of the product.

  const [heroActive, setHeroActive] = useState<Product | null>(null);

  // onProductSaved is called by ProductQuickView (via the onRefresh prop)
  // as an extra safety net — in addition to the bus event. It just
  // patches the local HomeClient state; the bus handles the rest.
  const onProductSaved = useCallback(
    (updated: Product) => {
      // Patch the central `data.products` array.
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === updated.id ? { ...p, ...updated } : p,
        ),
      }));
      // Patch hero-products state.
      setHeroProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)),
      );
      // Patch heroActive (if the edited product is currently open in
      // the Hero quick view).
      setHeroActive((prev) =>
        prev && prev.id === updated.id ? { ...prev, ...updated } : prev,
      );
    },
    [],
  );

  // Subscribe to the centralized "product saved" bus. This catches
  // saves from ProductQuickView instances we don't directly own (e.g.
  // the ones in MobileAppShell, CategoryExplorer, etc.) and refetches
  // the central data so EVERY home section reflects the edit.
  useEffect(() => {
    return subscribeToProductSaved((updated) => {
      // Patch the central `data.products` array (single source of
      // truth for every home section).
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === updated.id ? { ...p, ...updated } : p,
        ),
      }));
      // Patch hero-products state (Hero flanking cards).
      setHeroProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)),
      );
      // Patch heroActive (if the edited product is currently open).
      setHeroActive((prev) =>
        prev && prev.id === updated.id ? { ...prev, ...updated } : prev,
      );
      // Fire an async bootstrap + hero-products re-fetch in the
      // background to to sync the rest of the page.
      fetchBootstrap();
      fetchHeroProducts();
    });
  }, [fetchBootstrap, fetchHeroProducts]);

  const heroImages = data.gallery.map((g) => ({
    id: g.id,
    url: g.url,
    title: g.title,
  }));
  const youMightLike = data.products.slice(0, 12);

  // Hero uses the fast heroProducts first (renders almost instantly on
  // first paint). Once the full bootstrap data arrives, we still prefer
  // the heroProducts list because the Hero only needs ~12 premium
  // products — the bootstrap's full `data.products` is for the other
  // sections (ProductsSection, CategoryExplorer, etc.).
  const heroList = heroProducts.length > 0 ? heroProducts : data.products;

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Starlight headliner — Rolls-Royce-inspired fiber-optic ceiling.
          Fixed canvas at z-index -10: painted above the html base color,
          below EVERYTHING else, so stars always sit behind the writing.
          Section surfaces are translucent veils that let it glow through. */}
      <Starlight />
      <Nav />
      {/* Curved offers badge — fixed top-right on desktop (≥lg), auto-hides
          past the hero. Mobile sees offers via SlidySection instead. */}
      <OffersBadge offers={data.offers} />
      <GlobalUI products={data.products} onProductSaved={onProductSaved} />
      <MobileAppShell products={data.products} offers={data.offers}>
        {/* `relative` gives framer-motion's whileInView/scroll trackers a
            positioned container (fixes the "non-static position" warning). */}
        <main className="relative flex-1 pb-20">
          {/* Hero renders instantly with empty gallery — the orbit just
              shows the brand logo until images arrive. No full-screen
              spinner blocking the entire UI anymore. */}
          <Hero
            images={heroImages}
            products={heroList}
            onOpenProduct={setHeroActive}
          />
          {/* Diagonal image flow — premium multi-layer gallery preview
              with floating "Our Gallery" typography overlay. Sits right
              after the hero for maximum visual impact. */}
          <DiagonalImageFlow images={data.gallery} />
          <ScrollHeadline />
          <SubBrandsShowcase brands={data.subBrands} />
          <CategoryExplorer products={data.products} />
          <ProductsSection products={data.products} />
          {/* Weekly Price Update — live ticker of published prices, echoing
              the store's weekly FB/IG price posts. Chips are tappable:
              they open the product quick view. */}
          <PriceTicker products={data.products} onOpenProduct={setHeroActive} />
          {/* THE ONE FOOTPRINT — numbers that matter. Sits directly after
              the Products Catalog. */}
          <StatsCounter />

          {/* Below-the-fold sections — load progressively. They will
              render with skeletons until both (a) bootstrap data has
              arrived AND (b) their dynamic import has resolved. */}
          <BelowFoldSections
            data={data}
            youMightLike={youMightLike}
            loaded={loaded}
          />
        </main>
        <Footer />
      </MobileAppShell>
      {/* Product quick view opened from the Hero flanking cards */}
      <AnimatePresence>
        {heroActive && (
          <ProductQuickView
            key={heroActive.id}
            product={heroActive}
            onClose={() => setHeroActive(null)}
            onRefresh={onProductSaved}
          />
        )}
      </AnimatePresence>
      <AdminPanel />
      {/* Live Edit overlay — invisible until triple-tap of the hidden
          bottom-left trigger, then password-gated. Receives the same
          bootstrap data used by the page + a refresh callback so saved
          edits reflect instantly without a full reload. */}
      <LiveEditOverlay data={data} onRefresh={fetchBootstrap} />
    </div>
  );
}

type AnySection = React.ComponentType<any>;
type ModuleMap = Record<string, AnySection | null>;

/** Below-fold sections loaded as dynamic imports to reduce initial bundle.
 *
 *  Two loading phases:
 *    1. Code-split chunks are imported in parallel on mount.
 *    2. Section components render with whatever data is currently in
 *       `data` (empty until bootstrap resolves).
 *
 *  Sections that have no data to show simply render nothing rather than a
 *  permanent spinner — the page always feels responsive. */
function BelowFoldSections({
  data,
  youMightLike,
  loaded,
}: {
  data: Data;
  youMightLike: Product[];
  loaded: boolean;
}) {
  const [mods, setMods] = useState<ModuleMap>({
    VideosSection: null,
    InfoCardsArc: null,
    ExchangeSection: null,
    GalleryGlobe: null,
    AppInstallSection: null,
    YouMightLike: null,
    RecentlyViewed: null,
    PremiumInfoShowcase: null,
    TrustedBrands: null,
    TestimonialsSection: null,
    FaqSection: null,
    TrustBadges: null,
    ContactSection: null,
  });

  useEffect(() => {
    let cancelled = false;
    // Import all section modules in parallel. Each import is a separate
    // HTTP/2 stream so the browser can multiplex them — much faster than
    // sequential `await import()`.
    Promise.all([
      import("@/components/hey/sections/VideosSection"),
      import("@/components/hey/sections/InfoCardsArc"),
      import("@/components/hey/sections/ExchangeSection"),
      import("@/components/hey/sections/GalleryGlobe"),
      import("@/components/hey/sections/AppInstallSection"),
      import("@/components/hey/sections/YouMightLike"),
      import("@/components/hey/sections/RecentlyViewed"),
      import("@/components/hey/sections/PremiumInfoShowcase"),
      import("@/components/hey/sections/WarrantyAndBrands"),
      import("@/components/hey/sections/FaqAndTestimonials"),
      import("@/components/hey/sections/FaqAndTestimonials"),
      import("@/components/hey/sections/TrustBadges"),
      import("@/components/hey/sections/ContactSection"),
    ]).then(
      ([
        v,
        ic,
        ex,
        gg,
        ai,
        yml,
        rv,
        pis,
        wb2,
        ft1,
        ft2,
        tb,
        cs,
      ]) => {
        if (cancelled) return;
        setMods({
          VideosSection: v.VideosSection,
          InfoCardsArc: ic.InfoCardsArc,
          ExchangeSection: ex.ExchangeSection,
          GalleryGlobe: gg.GalleryGlobe,
          AppInstallSection: ai.AppInstallSection,
          YouMightLike: yml.YouMightLike,
          RecentlyViewed: rv.RecentlyViewed,
          PremiumInfoShowcase: pis.PremiumInfoShowcase,
          TrustedBrands: wb2.TrustedBrands,
          TestimonialsSection: ft1.TestimonialsSection,
          FaqSection: ft2.FaqSection,
          TrustBadges: tb.TrustBadges,
          ContactSection: cs.ContactSection,
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Skeleton shown only while a section's code chunk is still loading AND
  // we have bootstrap data to display in it. Once data is loaded we just
  // hide the section entirely until its chunk arrives — cleaner than
  // flashing a spinner after content has otherwise settled.
  const Skeleton = () => (
    <div className="flex min-h-[200px] items-center justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-bronze/20 border-t-bronze" />
    </div>
  );

  // Render helper: shows the section if (a) its module is loaded and
  // (b) it has data (or doesn't need any). Shows a Skeleton while the
  // chunk is still loading. Once `loaded` is true and the section still
  // has no data, renders `null` (no infinite spinner).
  const renderSection = (
    key: keyof typeof mods,
    hasData: boolean,
    needsData: boolean,
    props: Record<string, unknown>,
  ) => {
    const Comp = mods[key];
    if (Comp) {
      if (needsData && !hasData) return loaded ? null : <Skeleton />;
      return <Comp {...props} />;
    }
    if (needsData && loaded && !hasData) return null;
    return <Skeleton />;
  };

  return (
    <>
      {renderSection("VideosSection", data.videos.length > 0, true, { videos: data.videos })}
      {renderSection("InfoCardsArc", data.infoCards.length > 0, true, { cards: data.infoCards })}
      {renderSection("ExchangeSection", false, false, {})}
      {renderSection("GalleryGlobe", data.gallery.length > 0, true, { images: data.gallery })}
      {renderSection("AppInstallSection", false, false, {})}
      {renderSection("YouMightLike", youMightLike.length > 0, true, { products: youMightLike })}
      {mods.RecentlyViewed ? <mods.RecentlyViewed /> : null}
      {renderSection("PremiumInfoShowcase", data.infoCards.length > 0, true, { cards: data.infoCards })}
      {renderSection("TrustedBrands", false, false, {})}
      {renderSection("TestimonialsSection", data.testimonials.length > 0, true, { items: data.testimonials })}
      {renderSection("FaqSection", data.faqs.length > 0, true, { faqs: data.faqs })}
      {renderSection("TrustBadges", false, false, {})}
      {renderSection("ContactSection", data.branches.length > 0, true, { branches: data.branches })}
    </>
  );
}
