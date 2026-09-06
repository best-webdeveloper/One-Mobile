"use client";

import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import {
  ChevronUp,
  ChevronDown,
  Plus,
  Pencil,
  X,
  Lock,
  Loader2,
  Check,
  Eye,
  EyeOff,
  Upload,
  Link as LinkIcon,
  ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Save,
  KeyRound,
} from "lucide-react";
import type { Product, Offer } from "@/lib/types";
import { formatETB, BRAND } from "@/lib/brand";
import { useState, useRef, useEffect, useCallback } from "react";

/* ──────────────────────────────────────────────────────────────────
 * Vertical fullscreen card gallery — "Explore".
 *
 * True in-place editing: when "E" is pressed on a card, that same card
 * becomes editable — the user clicks any text on the card and edits it
 * right there. A floating "Add new card" button appears when in edit
 * mode, and the user can upload images directly from their device or
 * paste a URL.
 *
 * Cards persist to the database:
 *   • product cards → PUT /api/admin/products (name/subBrand/description/image)
 *   • offer cards   → PUT /api/admin/offers (title/badge/body)
 *   • custom cards  → PUT /api/slidy-cards (SiteSetting rows, category
 *     "slidy-card") — loaded on mount and re-inserted at their saved spot.
 * ────────────────────────────────────────────────────────────────── */

type TextureKey =
  | "carbon"
  | "glass"
  | "metallic"
  | "holographic"
  | "liquid"
  | "architectural"
  | "paper"
  | "mesh";

/** JSON shape of a persisted custom card (mirrors /api/slidy-cards). */
type SlidyCardJson = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl?: string;
  textureKey: string;
  insertAfter?: string | null;
};

type Texture = {
  key: TextureKey;
  label: string;
  bg: string;
  glow: string;
  cardBorder: string;
  textOnCard: string;
  accentOnCard: string;
  textMuted: string;
};

const TEXTURES: Record<TextureKey, Texture> = {
  carbon: {
    key: "carbon",
    label: "Carbon",
    bg: "radial-gradient(ellipse at 30% 20%, oklch(0.22 0.01 78) 0%, oklch(0.13 0 78) 60%), repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 6px)",
    glow: "oklch(0.84 0.14 84 / 0.26)",
    cardBorder: "border-[oklch(0.84_0.14_76)]/40",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.86_0.12_74)]",
    textMuted: "text-white/60",
  },
  glass: {
    key: "glass",
    label: "Glass",
    bg: "linear-gradient(135deg, oklch(0.21 0.01 78) 0%, oklch(0.15 0.01 78) 100%), radial-gradient(circle at 70% 30%, oklch(0.93 0.02 78 / 0.16), transparent 50%)",
    glow: "oklch(0.93 0.02 78 / 0.2)",
    cardBorder: "border-[oklch(0.93_0.05_87)]/40",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.93_0.05_87)]",
    textMuted: "text-white/60",
  },
  metallic: {
    key: "metallic",
    label: "Metallic",
    bg: "linear-gradient(135deg, oklch(0.28 0.01 78) 0%, oklch(0.18 0 78) 50%, oklch(0.22 0.01 78) 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 3px)",
    glow: "oklch(0.88 0.09 84 / 0.22)",
    cardBorder: "border-[oklch(0.9_0.09_82)]/45",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.9_0.09_82)]",
    textMuted: "text-white/60",
  },
  holographic: {
    key: "holographic",
    label: "Holographic",
    bg: "linear-gradient(135deg, oklch(0.26 0.03 78) 0%, oklch(0.2 0.02 78) 40%, oklch(0.23 0.07 322) 70%, oklch(0.26 0.02 78) 100%)",
    glow: "oklch(0.76 0.15 84 / 0.24)",
    cardBorder: "border-[oklch(0.76_0.15_58)]/45",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.82_0.13_62)]",
    textMuted: "text-white/60",
  },
  liquid: {
    key: "liquid",
    label: "Liquid",
    bg: "radial-gradient(circle at 20% 80%, oklch(0.3 0.1 340) 0%, transparent 50%), radial-gradient(circle at 80% 20%, oklch(0.26 0.08 340) 0%, transparent 50%), linear-gradient(135deg, oklch(0.18 0.04 322) 0%, oklch(0.14 0.02 322) 100%)",
    glow: "oklch(0.72 0.13 340 / 0.28)",
    cardBorder: "border-[oklch(0.72_0.14_45)]/50",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.84_0.1_62)]",
    textMuted: "text-white/60",
  },
  architectural: {
    key: "architectural",
    label: "Architectural",
    bg: "linear-gradient(135deg, oklch(0.2 0.01 78) 0%, oklch(0.14 0 78) 100%), linear-gradient(oklch(0.84 0.13 84 / 0.08) 1px, transparent 1px), linear-gradient(90deg, oklch(0.84 0.13 84 / 0.08) 1px, transparent 1px)",
    glow: "oklch(0.78 0.13 84 / 0.2)",
    cardBorder: "border-[oklch(0.86_0.12_74)]/35",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.88_0.08_82)]",
    textMuted: "text-white/60",
  },
  paper: {
    key: "paper",
    label: "Paper",
    bg: "linear-gradient(135deg, oklch(0.85 0.01 78) 0%, oklch(0.78 0.01 78) 100%), repeating-linear-gradient(0deg, rgba(0,0,0,0.015) 0px, rgba(0,0,0,0.015) 1px, transparent 1px, transparent 4px)",
    glow: "oklch(0.45 0.02 78 / 0.18)",
    cardBorder: "border-[oklch(0.55_0.12_60)]/45",
    textOnCard: "text-[oklch(0.18_0.01_70)]",
    accentOnCard: "text-[oklch(0.45_0.10_65)]",
    textMuted: "text-[oklch(0.30_0.02_70)]/70",
  },
  mesh: {
    key: "mesh",
    label: "Mesh",
    bg: "linear-gradient(135deg, oklch(0.2 0.01 78) 0%, oklch(0.14 0.01 78) 100%), radial-gradient(circle at 50% 50%, oklch(0.84 0.14 84 / 0.12), transparent 60%)",
    glow: "oklch(0.84 0.14 84 / 0.2)",
    cardBorder: "border-[oklch(0.88_0.1_80)]/40",
    textOnCard: "text-white",
    accentOnCard: "text-[oklch(0.9_0.08_84)]",
    textMuted: "text-white/60",
  },
};

const TEXTURE_LIST = Object.values(TEXTURES);

type GalleryCard = {
  id: string;
  kind: "product" | "offer" | "custom";
  name: string;
  tagline: string;
  description: string;
  stats: { label: string; value: string }[];
  imageUrl?: string;
  textureKey: TextureKey;
  product?: Product;
  offer?: Offer;
};

function textureForIndex(i: number): TextureKey {
  return TEXTURE_LIST[i % TEXTURE_LIST.length].key;
}

function buildCards(products: Product[], offers: Offer[], customCards: SlidyCardJson[] = []): GalleryCard[] {
  const cards: GalleryCard[] = [];
  const max = Math.min(products.length, 30);
  for (let i = 0; i < max; i++) {
    const p = products[i];
    const stats: { label: string; value: string }[] = [];
    if (p.brand) stats.push({ label: "Brand", value: p.brand });
    if (p.subBrand) stats.push({ label: "Line", value: p.subBrand });
    if (p.price) stats.push({ label: "Price", value: formatETB(p.price) });
    stats.push({ label: "Category", value: p.category });

    cards.push({
      id: `p-${p.id}`,
      kind: "product",
      name: p.name,
      tagline: p.subBrand ?? p.category,
      description: p.description ?? "",
      stats,
      imageUrl: p.image ?? undefined,
      textureKey: textureForIndex(i),
      product: p,
    });
    if (i > 0 && i % 6 === 0) {
      const offer = offers[Math.floor(i / 6) - 1];
      if (offer) {
        cards.push({
          id: `o-${offer.id}`,
          kind: "offer",
          name: offer.title,
          tagline: offer.badge ?? "Limited",
          description: offer.body ?? "",
          stats: [],
          textureKey: textureForIndex(i + 1),
          offer,
        });
      }
    }
  }
  // Re-insert persisted custom cards at their saved position (after the
  // card whose id matches insertAfter, or appended at the end).
  for (const cc of customCards) {
    const card: GalleryCard = {
      id: cc.id,
      kind: "custom",
      name: cc.name,
      tagline: cc.tagline,
      description: cc.description,
      stats: [],
      imageUrl: cc.imageUrl,
      textureKey: (TEXTURES[cc.textureKey as TextureKey]?.key ?? "carbon") as TextureKey,
    };
    const anchorIdx = cc.insertAfter
      ? cards.findIndex((c) => c.id === cc.insertAfter)
      : -1;
    if (anchorIdx >= 0) cards.splice(anchorIdx + 1, 0, card);
    else cards.push(card);
  }
  return cards;
}

export function SlidySection({
  products,
  offers,
}: {
  products: Product[];
  offers: Offer[];
}) {
  const [cards, setCards] = useState<GalleryCard[]>(() =>
    buildCards(products, offers)
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  // Custom cards loaded from /api/slidy-cards (kept so the rebuild effect
  // below can re-merge them when products/offers refresh).
  const customCardsRef = useRef<SlidyCardJson[]>([]);

  // Password prompt — opens before any Add / Edit action. One click on the
  // button is all it takes; the prompt asks for the password every time.
  const [pwPromptOpen, setPwPromptOpen] = useState<null | "add" | string>(null);

  // Load persisted custom cards once, then merge into the deck.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/slidy-cards")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j: { items?: SlidyCardJson[] }) => {
        if (cancelled || !j.items?.length) return;
        customCardsRef.current = j.items;
        setCards(buildCards(products, offers, j.items));
      })
      .catch(() => {/* offline — deck stays product-built */});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setCards(buildCards(products, offers, customCardsRef.current));
  }, [products, offers]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scrollRef });
  const progressWidth = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-card-idx]"));
    if (items.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const e of entries) {
          if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
        }
        if (best && best.isIntersecting) {
          const idx = Number(
            (best.target as HTMLElement).dataset.cardIdx ?? "0"
          );
          setActiveIdx(idx);
        }
      },
      { root: el, threshold: [0.4, 0.6, 0.8] }
    );
    items.forEach((it) => io.observe(it));
    return () => io.disconnect();
  }, [cards.length]);

  const scrollToIdx = useCallback((idx: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`[data-card-idx="${idx}"]`);
    if (target) {
      el.scrollTo({ top: target.offsetTop, behavior: "smooth" });
    }
  }, []);

  if (cards.length === 0) return null;
  const total = cards.length;
  const current = String(activeIdx + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");

  // ── Persistence ────────────────────────────────────────────────────
  // Product cards → /api/admin/products · Offer cards → /api/admin/offers
  // Custom cards → /api/slidy-cards. Password travels as ?pw= (server
  // verifies on write routes).
  async function persistCard(updated: GalleryCard, insertAfter?: string | null) {
    setSaveState("saving");
    try {
      if (updated.kind === "product" && updated.product) {
        const res = await fetch(`/api/admin/products?pw=${EDIT_PASSWORD}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: updated.product.id,
            name: updated.name,
            subBrand: updated.tagline || null,
            description: updated.description || null,
            image: updated.imageUrl ?? null,
          }),
        });
        if (!res.ok) throw new Error(`products ${res.status}`);
      } else if (updated.kind === "offer" && updated.offer) {
        const res = await fetch(`/api/admin/offers?pw=${EDIT_PASSWORD}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: updated.offer.id,
            title: updated.name,
            badge: updated.tagline || null,
            body: updated.description || null,
          }),
        });
        if (!res.ok) throw new Error(`offers ${res.status}`);
      } else {
        const res = await fetch(`/api/slidy-cards?pw=${EDIT_PASSWORD}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            card: {
              id: updated.id,
              name: updated.name,
              tagline: updated.tagline,
              description: updated.description,
              imageUrl: updated.imageUrl,
              textureKey: updated.textureKey,
              insertAfter: insertAfter ?? null,
            },
          }),
        });
        if (!res.ok) throw new Error(`slidy-cards ${res.status}`);
        // Track the persisted card so product/offer refreshes re-merge it.
        const json: SlidyCardJson = {
          id: updated.id,
          name: updated.name,
          tagline: updated.tagline,
          description: updated.description,
          imageUrl: updated.imageUrl,
          textureKey: updated.textureKey,
          insertAfter: insertAfter ?? null,
        };
        const list = customCardsRef.current;
        const at = list.findIndex((c) => c.id === updated.id);
        if (at >= 0) list[at] = json;
        else list.push(json);
      }
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 1800);
    } catch {
      setSaveState("error");
      setTimeout(() => setSaveState("idle"), 3200);
    }
  }

  function handleCardSaved(updated: GalleryCard) {
    setCards((prev) => {
      const next = prev.map((c) => (c.id === updated.id ? updated : c));
      const idx = next.findIndex((c) => c.id === updated.id);
      const insertAfter = idx > 0 ? next[idx - 1].id : null;
      void persistCard(updated, insertAfter);
      return next;
    });
    setEditingCardId(null);
  }
  function requestAddCard() {
    // Password prompt first; on success, addNewCard runs.
    setPwPromptOpen("add");
  }
  function addNewCard() {
    // Insert a new blank card after the current one and open the editor
    const newCard: GalleryCard = {
      id: `custom-${Date.now()}`,
      kind: "custom",
      name: "New card",
      tagline: "Tap to edit",
      description: "",
      stats: [],
      textureKey: textureForIndex(cards.length),
    };
    setCards((prev) => {
      const next = [...prev];
      next.splice(activeIdx + 1, 0, newCard);
      return next;
    });
    setEditingCardId(newCard.id);
    setTimeout(() => {
      scrollToIdx(activeIdx + 1);
    }, 100);
  }
  function requestEditCard(cardId: string) {
    setPwPromptOpen(cardId);
  }
  function onPwSuccess() {
    const target = pwPromptOpen;
    setPwPromptOpen(null);
    if (target === "add") {
      addNewCard();
    } else if (target) {
      setEditingCardId(target);
    }
  }

  return (
    <div className="relative flex h-[100svh] flex-col bg-background">
      {/* Header */}
      <div className="relative z-20 mt-16 flex shrink-0 items-center justify-between border-b border-[var(--gold-hairline)] bg-background/70 px-5 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.55rem] uppercase tracking-widest text-gold">
            Explore
          </span>
          <span className="hidden font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground sm:inline">
            · vertical gallery · scroll to traverse
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* Save status — confirms DB persistence after card edits */}
          {saveState !== "idle" && (
            <span
              aria-live="polite"
              className={`flex items-center gap-1 font-mono text-[0.55rem] uppercase tracking-widest ${
                saveState === "saving"
                  ? "text-champagne"
                  : saveState === "saved"
                    ? "text-emerald"
                    : "text-[oklch(0.62_0.2_25)]"
              }`}
            >
              {saveState === "saving" && <Loader2 className="h-3 w-3 animate-spin" />}
              {saveState === "saved" && <CheckCircle2 className="h-3 w-3" />}
              {saveState === "error" && <AlertTriangle className="h-3 w-3" />}
              {saveState === "saving"
                ? "Saving…"
                : saveState === "saved"
                  ? "Saved"
                  : "Save failed"}
            </span>
          )}
          {/* Progress bar (read-only indicator) */}
          <div className="relative h-1 w-16 overflow-hidden rounded-full bg-gold/15 sm:w-24">
            <motion.div
              style={{ width: progressWidth }}
              className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-gold-bright via-gold to-amber shadow-[0_0_10px_oklch(0.84_0.14_76/0.7)]"
            />
          </div>
          <span className="font-mono text-[0.7rem] tabular-nums text-ivory">
            <span className="text-champagne">{current}</span>
            <span className="text-muted-foreground"> / {totalStr}</span>
          </span>
          {/* Add new card button — inside the header so it can't overlap
              anything. Always visible at 45% opacity, full on hover. */}
          <button
            onClick={requestAddCard}
            className="flex h-8 items-center gap-1.5 rounded-full border border-gold/40 bg-black/60 px-3 text-champagne backdrop-blur-md opacity-45 transition-all hover:opacity-100 hover:border-gold/70 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)]"
            aria-label="Add new card"
            title="Add new card"
          >
            <Plus className="h-4 w-4" />
            <span className="text-xs font-semibold">Add</span>
          </button>
        </div>
      </div>

      {/* Vertical scroll track */}
      <div
        ref={scrollRef}
        className="relative flex-1 snap-y snap-mandatory overflow-y-auto scroll-luxe"
        style={{ scrollBehavior: "smooth" }}
      >
        {cards.map((card, i) => (
          <CardStage
            key={card.id}
            card={card}
            idx={i}
            total={total}
            isActive={i === activeIdx}
            isEditing={editingCardId === card.id}
            onEdit={() => requestEditCard(card.id)}
            onCloseEdit={() => setEditingCardId(null)}
            onSaveEdit={handleCardSaved}
          />
        ))}
        <div className="h-[10vh]" aria-hidden />
      </div>

      {/* Up/down nav */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
        <button
          onClick={() => scrollToIdx(Math.max(0, activeIdx - 1))}
          disabled={activeIdx === 0}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/55 text-ivory backdrop-blur-md transition-all hover:border-gold/60 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)] disabled:opacity-30"
          aria-label="Previous"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
        <button
          onClick={() => scrollToIdx(Math.min(total - 1, activeIdx + 1))}
          disabled={activeIdx === total - 1}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/55 text-ivory backdrop-blur-md transition-all hover:border-gold/60 hover:bg-gradient-to-b hover:from-gold-bright hover:via-gold hover:to-amber hover:text-[oklch(0.14_0.02_55)] hover:shadow-[0_2px_16px_-5px_oklch(0.84_0.14_76/0.65)] disabled:opacity-30"
          aria-label="Next"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Password prompt — opens before Add / Edit actions. */}
      <PasswordPrompt
        open={pwPromptOpen !== null}
        onClose={() => setPwPromptOpen(null)}
        onSuccess={onPwSuccess}
      />
    </div>
  );
}

/* === Card stage — one card per viewport.
 * When `isEditing` is true, the SAME card becomes editable in place.
 * The "E" edit button is always visible at 45% opacity (full on hover).
 * Cards do NOT open a product detail view — the explorer is a standalone
 * immersive showcase. */
function CardStage({
  card,
  idx,
  total,
  isActive,
  isEditing,
  onEdit,
  onCloseEdit,
  onSaveEdit,
}: {
  card: GalleryCard;
  idx: number;
  total: number;
  isActive: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onCloseEdit: () => void;
  onSaveEdit: (card: GalleryCard) => void;
}) {
  const tex = TEXTURES[card.textureKey];

  // Live editable state — bound to contentEditable via key + dangerouslySetInnerHTML.
  const [name, setName] = useState(card.name);
  const [tagline, setTagline] = useState(card.tagline);
  const [description, setDescription] = useState(card.description);
  const [imageUrl, setImageUrl] = useState(card.imageUrl ?? "");
  const [textureKey, setTextureKey] = useState<TextureKey>(card.textureKey);

  // Reset when the card changes
  useEffect(() => {
    setName(card.name);
    setTagline(card.tagline);
    setDescription(card.description);
    setImageUrl(card.imageUrl ?? "");
    setTextureKey(card.textureKey);
  }, [card.id, card.name, card.tagline, card.description, card.imageUrl, card.textureKey]);

  // Image picker state
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileUpload(file: File) {
    setUploading(true);
    setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      const { url } = (await res.json()) as { url: string };
      setImageUrl(url);
      setShowImagePicker(false);
      setImageUrlInput("");
    } catch (e) {
      setUploadErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }
  function applyImageUrl() {
    const u = imageUrlInput.trim();
    if (!u) return;
    setImageUrl(u);
    setShowImagePicker(false);
    setImageUrlInput("");
  }

  function save() {
    onSaveEdit({
      ...card,
      name,
      tagline,
      description,
      imageUrl: imageUrl || undefined,
      textureKey,
    });
  }

  const liveTex = TEXTURES[textureKey];

  function editableProps(
    value: string,
    onChange: (v: string) => void,
    opts: { multiline?: boolean; placeholder?: string } = {}
  ) {
    return {
      contentEditable: isEditing,
      suppressContentEditableWarning: true,
      spellCheck: false,
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        if (!isEditing) return;
        const text = opts.multiline
          ? e.currentTarget.innerText.replace(/\u00a0/g, " ")
          : e.currentTarget.textContent ?? "";
        onChange(text.trim());
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (!isEditing) return;
        if (!opts.multiline && e.key === "Enter") {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      },
      "data-placeholder": opts.placeholder,
      className: isEditing
        ? "hey-editable outline-none focus:bg-gold/[0.06] focus:ring-2 focus:ring-gold/40 rounded-md transition-colors cursor-text"
        : "",
      dangerouslySetInnerHTML: { __html: escapeHtml(value) },
    };
  }

  return (
    <section
      data-card-idx={idx}
      className="flex snap-center items-center justify-center px-4 py-[6vh] sm:px-8"
      style={{ minHeight: "100svh" }}
    >
      <motion.div
        initial={false}
        animate={{
          scale: isActive ? 1 : 0.86,
          opacity: isActive ? 1 : 0.18,
          filter: isActive ? "blur(0px)" : "blur(6px)",
          y: isActive ? 0 : idx % 2 === 0 ? 12 : -12,
        }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full max-w-4xl overflow-hidden rounded-3xl border shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_60px_-15px_var(--card-glow)] ${
          isEditing ? "ring-2 ring-gold/60" : ""
        }`}
        style={
          {
            background: liveTex.bg,
            borderColor: "color-mix(in oklch, currentColor 20%, transparent)",
            ["--card-glow" as string]: liveTex.glow,
          } as React.CSSProperties
        }
      >
        {/* Border ring */}
        <div
          className={`pointer-events-none absolute inset-0 rounded-3xl border ${liveTex.cardBorder}`}
        />

        {/* Image — click to change when editing */}
        <div
          className={`group/img relative aspect-[16/9] w-full overflow-hidden ${
            isEditing ? "cursor-pointer" : ""
          }`}
          onClick={() => {
            if (isEditing) setShowImagePicker((s) => !s);
          }}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div
              className={`flex h-full w-full flex-col items-center justify-center gap-2 ${
                isEditing ? "bg-black/40" : ""
              }`}
            >
              {isEditing ? (
                <>
                  <ImageIcon className="h-10 w-10 text-ivory/40" />
                  <span className="text-xs text-ivory/60">Click to add image</span>
                </>
              ) : null}
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          {isEditing && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/img:opacity-100">
              <div className="flex items-center gap-2 rounded-full bg-gradient-to-b from-gold-bright via-gold to-amber px-4 py-2 text-sm font-semibold text-[oklch(0.14_0.02_55)] shadow-[0_0_0_1px_oklch(0.93_0.05_87/0.35),0_4px_16px_-4px_oklch(0.7_0.16_58/0.55)]">
                <Upload className="h-4 w-4" />
                Change image
              </div>
            </div>
          )}
        </div>

        {/* Image picker popover (only when editing) */}
        <AnimatePresence>
          {isEditing && showImagePicker && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-b border-gold/25 bg-black/50"
            >
              <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload from device
                    </>
                  )}
                </button>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Paste image URL…"
                      className="w-full rounded-full border border-white/10 bg-black/50 py-2.5 pl-10 pr-4 text-sm text-ivory placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/25"
                    />
                  </div>
                  <button
                    onClick={applyImageUrl}
                    disabled={!imageUrlInput.trim()}
                    className="rounded-full border border-gold/40 bg-gold/10 px-4 py-2.5 text-sm font-medium text-champagne transition-colors hover:bg-gold/20 disabled:opacity-40"
                  >
                    Use
                  </button>
                </div>
              </div>
              {uploadErr && (
                <p className="px-3 pb-2 text-xs text-[oklch(0.7_0.2_25)]">{uploadErr}</p>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                  e.currentTarget.value = "";
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ambient glow */}
        <motion.div
          aria-hidden
          animate={{ opacity: isActive ? 0.9 : 0.3 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute -inset-20 rounded-full blur-[100px]"
          style={{ background: liveTex.glow }}
        />

        {/* "E" edit button — always visible at 45% opacity. One click →
            password prompt → editor opens. */}
        {!isEditing && (
          <button
            onClick={onEdit}
            className={`absolute right-3 top-3 z-30 flex h-7 w-7 items-center justify-center rounded-full border bg-black/55 backdrop-blur-md transition-all hover:scale-105 hover:opacity-100 ${liveTex.cardBorder} ${liveTex.accentOnCard} opacity-45`}
            aria-label="Edit this card"
            title="Edit card"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}

        {/* === CARD CONTENT — text becomes editable in place when isEditing === */}
        <div className={`relative z-10 p-8 sm:p-12 ${liveTex.textOnCard}`}>
          {/* Index + texture label */}
          <div className="mb-6 flex items-center justify-between">
            <span
              className={`font-mono text-[0.55rem] uppercase tracking-[0.3em] ${liveTex.accentOnCard}`}
            >
              {String(idx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span
              className={`font-mono text-[0.5rem] uppercase tracking-[0.25em] ${liveTex.textMuted}`}
            >
              {liveTex.label} · {card.kind}
            </span>
          </div>

          {/* Tagline — editable */}
          <div
            {...editableProps(tagline, setTagline, { placeholder: "Tagline" })}
            className={`mb-2 font-mono text-[0.6rem] uppercase tracking-[0.3em] ${liveTex.accentOnCard}`}
          />

          {/* Name — editable */}
          <h2
            {...editableProps(name, setName, { placeholder: "Card name" })}
            className="font-display text-3xl font-medium leading-[1.05] tracking-tight sm:text-5xl"
          />

          {/* Description — editable multiline */}
          <div
            {...editableProps(description, setDescription, {
              multiline: true,
              placeholder: "Tap here to add a description…",
            })}
            className={`mt-5 max-w-2xl whitespace-pre-line text-pretty text-sm leading-relaxed sm:text-base ${liveTex.textMuted}`}
          />

          {/* Texture picker — only when editing */}
          {isEditing && (
            <div className="mt-6">
              <div className={`mb-2 font-mono text-[0.5rem] uppercase tracking-widest ${liveTex.textMuted}`}>
                Background texture
              </div>
              <div className="flex flex-wrap gap-2">
                {TEXTURE_LIST.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTextureKey(t.key)}
                    className={`relative flex h-10 items-center justify-center rounded-lg border px-2.5 text-[0.5rem] font-mono uppercase tracking-wider transition-all ${
                      textureKey === t.key
                        ? "border-gold ring-2 ring-gold/40 shadow-[0_0_14px_-2px_oklch(0.84_0.14_76/0.5)]"
                        : "border-white/10 hover:border-gold/50"
                    }`}
                    style={{ background: t.bg }}
                  >
                    <span className="rounded bg-black/55 px-1 py-0.5 text-ivory">
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CTA — offer cards still have a Claim link; product cards
              no longer open from the explorer. */}
          {!isEditing && card.kind === "offer" && (
            <div className="mt-8">
              <a
                href={BRAND.instagram}
                target="_blank"
                rel="noreferrer"
                className="btn-gold inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
              >
                Claim this offer
              </a>
            </div>
          )}

          {/* Save / Cancel — only when editing */}
          {isEditing && (
            <div className="mt-8 flex flex-wrap gap-2">
              <button
                onClick={save}
                className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                <Save className="h-4 w-4" />
                Save card
              </button>
              <button
                onClick={onCloseEdit}
                className="inline-flex items-center gap-2 rounded-full border border-gold/30 px-5 py-2.5 text-sm font-medium transition-colors hover:border-gold/50 hover:bg-gold/10"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br />");
}

/* === Password prompt — opens before any Add / Edit action.
 * Asks for the password each time (no session persistence), so the
 * owner always re-confirms before making changes. */
const EDIT_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";

function PasswordPrompt({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (!open) {
      setPw("");
      setErr(false);
      setShowPw(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function tryAuth() {
    if (pw === EDIT_PASSWORD) {
      onSuccess();
    } else {
      setErr(true);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-6"
        >
          <div
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onClose}
          >
            {/* ambient gold pool behind the modal (decorative) */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-[90px]"
            />
          </div>
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 26, stiffness: 280 }}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--gold-hairline)] surface-obsidian grain p-6 text-center shadow-gold-deep"
          >
            {/* top gold catch-light (decorative) */}
            <div aria-hidden className="divider-gold absolute inset-x-0 top-0" />
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold-bright shadow-[0_0_24px_-4px_oklch(0.78_0.15_70/0.45)]">
              <KeyRound className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg text-ivory">Editor access</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the password to continue. You'll be asked each time.
            </p>
            <div className="relative mt-5">
              <input
                type={showPw ? "text" : "password"}
                value={pw}
                autoFocus
                onChange={(e) => {
                  setPw(e.target.value);
                  setErr(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") tryAuth();
                }}
                placeholder="Password"
                className={`w-full rounded-full border bg-black/50 py-3 pl-5 pr-12 text-center text-ivory placeholder:text-muted-foreground focus:outline-none ${
                  err
                    ? "border-[oklch(0.62_0.22_25)] focus:ring-2 focus:ring-[oklch(0.62_0.22_25)]/30"
                    : "border-white/10 focus:border-gold/60 focus:ring-2 focus:ring-gold/25"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-ivory"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {err && (
              <p className="mt-2 text-xs text-[oklch(0.7_0.2_25)]">
                Wrong password. Try again.
              </p>
            )}
            <button
              onClick={tryAuth}
              disabled={!pw}
              className="btn-gold mt-4 w-full rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-40"
            >
              Unlock
            </button>
            <button
              onClick={onClose}
              className="mt-2 w-full rounded-full px-5 py-2 text-xs text-muted-foreground transition-colors hover:text-ivory"
            >
              Cancel
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
