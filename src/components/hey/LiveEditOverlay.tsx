"use client";

/**
 * ─────────────────────────────────────────────────────────────────────
 *  ONE Mobile — Live Edit Overlay  (v1.0)
 * ─────────────────────────────────────────────────────────────────────
 *
 *  A SELF-CONTAINED inline-editing layer that sits ON TOP of the existing
 *  website and does NOT modify any existing component. It is mounted with
 *  a single line in HomeClient.tsx:
 *
 *      <LiveEditOverlay data={data} onRefresh={fetchBootstrap} />
 *
 *  How it works (the user's request, verbatim):
 *    1.  A HIDDEN, invisible trigger lives on the home page.
 *    2.  Touching/clicking it 3 times (within 2.5s) opens a password prompt.
 *    3.  After the correct password, the WHOLE website becomes editable
 *        in place — you can click ANY word and edit it, add products while
 *        seeing them appear directly on the page, add images / story /
 *        stores / videos-with-links, etc.
 *    4.  Every edit is saved to the database through the existing
 *        /api/admin/[entity] CRUD endpoint. After save, the page data is
 *        refreshed fast (no full reload) so the new info shows immediately.
 *    5.  A floating toolbar offers: Add Product / Video / Image / Story /
 *        Store / Sub-Brand / Offer / Info Card / FAQ / Testimonial,
 *        plus "Download Source" (updated ZIP with this feature) and
 *        "Done Editing".
 *
 *  Design constraints honoured:
 *    • No existing section/component is modified — only this file is new
 *      plus a 1-line mount in HomeClient.tsx.
 *    • The visible website is 100% unchanged until the owner triple-taps
 *      the hidden trigger and enters the password.
 *
 *  Auth: shares the admin password ("onemobile2026") used across the app, kept
 *  in sessionStorage so a refresh keeps you in edit mode for the session.
 * ─────────────────────────────────────────────────────────────────────
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  X, Lock, ShieldCheck, Eye, EyeOff, Check, Loader2, Upload, Link as LinkIcon,
  Plus, Save, LogOut, Pencil, Package, Film, Image as ImageIcon,
  Clock, Tag, MapPin, Layers, HelpCircle, MessageSquare, CreditCard,
  Sparkles, Settings, ImagePlus, MousePointerClick, RotateCcw,
} from "lucide-react";
import type {
  Product, Video, GalleryImage, InfoCard, Timeline, Offer, Branch,
  SubBrand, Faq, Testimonial,
} from "@/lib/types";
import { formatETB } from "@/lib/brand";

// ─── Auth ────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";
const SESSION_KEY = "hey-live-edit";

// ─── Types ───────────────────────────────────────────────────────────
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

type EntitySlug =
  | "products" | "videos" | "gallery" | "timeline" | "offers"
  | "branches" | "sub-brands" | "faqs" | "testimonials" | "info-cards";

/** A single editable target discovered in the DOM. */
type EditTarget = {
  entity: EntitySlug;
  id: string;
  field: string;
  kind: "text" | "number" | "image";
};

/** Field definition for the Add-Entity modal. */
type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "toggle" | "image";
  options?: string[];
  default?: string | number | boolean;
  required?: boolean;
  placeholder?: string;
};

// ════════════════════════════════════════════════════════════════════
//  Helpers
// ════════════════════════════════════════════════════════════════════

/** Collapse all whitespace runs to a single space + trim. Robust text key. */
function normalize(s: string | null | undefined): string {
  if (!s) return "";
  return String(s).replace(/\s+/g, " ").trim();
}

/** Mirror of brand.formatETB — kept local to avoid import side effects. */
function fmtETB(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n) + " ETB";
}

/** Parse a possibly-formatted price string ("6,000 ETB" / "6000" / "6 000") → number. */
function parseNumber(s: string): number | null {
  const digits = s.replace(/[^\d.-]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

/** Normalize an <img src> for matching: strip origin + cache-bust query. */
function normalizeSrc(src: string | null | undefined): string {
  if (!src) return "";
  let s = String(src).trim();
  try {
    // strip origin so "/uploads/x.jpg" and "http://host/uploads/x.jpg" match
    const u = new URL(s, "http://__local__");
    s = u.pathname + u.search;
  } catch {
    /* keep raw */
  }
  // strip cache-bust ?v=… / ?t=…
  s = s.replace(/[?&](v|t|cb|_)=\d+/g, "");
  return s;
}

// ════════════════════════════════════════════════════════════════════
//  computeUid — stable per-element identifier (ELEMENT-SPECIFIC overrides)
// ════════════════════════════════════════════════════════════════════
//  Each element instance gets a unique uid based on its DOM path from
//  the nearest sectioning ancestor. This means editing "Original" in the
//  nav does NOT change "Original" in the hero — only the specific element
//  whose uid matches. Solves "only change the place I said".
const SECTIONING_TAGS = new Set([
  "SECTION", "FOOTER", "HEADER", "NAV", "MAIN", "ASIDE", "ARTICLE", "FORM",
]);

function computeUid(el: Element): string {
  // Find nearest anchoring ancestor (has id, or is a sectioning element).
  let anchor: Element | null = null;
  let cur: Element | null = el;
  while (cur && cur !== document.body) {
    if (cur.id || SECTIONING_TAGS.has(cur.tagName)) {
      anchor = cur;
      break;
    }
    cur = cur.parentElement;
  }
  if (!anchor) anchor = document.body;

  // Anchor identifier: id or tag, plus its position among siblings of same tag.
  const anchorParent = anchor.parentElement;
  let anchorIdx = 0;
  if (anchorParent) {
    const sibs = [...anchorParent.children].filter((c) => c.tagName === anchor!.tagName);
    anchorIdx = sibs.indexOf(anchor);
  }
  const anchorId = anchor.id || `${anchor.tagName.toLowerCase()}${anchorIdx}`;

  // Path from anchor down to el (tag + position among same-tag siblings).
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== anchor) {
    const parent = node.parentElement;
    if (!parent) break;
    const sibs = [...parent.children].filter((c) => c.tagName === node!.tagName);
    const idx = sibs.indexOf(node);
    parts.unshift(`${node.tagName.toLowerCase()}${idx}`);
    node = parent;
  }
  return `${anchorId}::${parts.join(">")}`;
}

/** Upload an image file → returns { url } from /api/upload. */
async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`/api/upload?pw=${ADMIN_PASSWORD}`, { method: "POST", body: fd });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || `Upload failed (${res.status})`);
  }
  const data = (await res.json()) as { url: string };
  return data.url;
}

// ════════════════════════════════════════════════════════════════════
//  Signature builder — map text/image → DB record + field
// ════════════════════════════════════════════════════════════════════

/** Build two lookup maps from the current page data:
 *    textMap: normalizedText → EditTarget
 *    imgMap : normalizedSrc  → EditTarget
 *  First-write wins. Long, unique strings (descriptions, quotes) dominate. */
function buildSignatures(data: Data) {
  const textMap = new Map<string, EditTarget>();
  const imgMap = new Map<string, EditTarget>();

  const addText = (text: unknown, target: EditTarget) => {
    const norm = normalize(text as string);
    if (norm.length < 2) return;
    if (!textMap.has(norm)) textMap.set(norm, target);
  };
  const addImg = (src: unknown, target: EditTarget) => {
    const norm = normalizeSrc(src as string);
    if (!norm) return;
    if (!imgMap.has(norm)) imgMap.set(norm, target);
  };

  for (const p of data.products) {
    addText(p.name, { entity: "products", id: p.id, field: "name", kind: "text" });
    addText(fmtETB(p.price), { entity: "products", id: p.id, field: "price", kind: "number" });
    if (p.oldPrice) addText(fmtETB(p.oldPrice), { entity: "products", id: p.id, field: "oldPrice", kind: "number" });
    addText(p.description, { entity: "products", id: p.id, field: "description", kind: "text" });
    addText(p.brand, { entity: "products", id: p.id, field: "brand", kind: "text" });
    addImg(p.image, { entity: "products", id: p.id, field: "image", kind: "image" });
  }
  for (const v of data.videos) {
    addText(v.title, { entity: "videos", id: v.id, field: "title", kind: "text" });
    addText(v.description, { entity: "videos", id: v.id, field: "description", kind: "text" });
    addImg(v.thumbnail, { entity: "videos", id: v.id, field: "thumbnail", kind: "image" });
  }
  for (const g of data.gallery) {
    addText(g.title, { entity: "gallery", id: g.id, field: "title", kind: "text" });
    addImg(g.url, { entity: "gallery", id: g.id, field: "url", kind: "image" });
  }
  for (const c of data.infoCards) {
    addText(c.title, { entity: "info-cards", id: c.id, field: "title", kind: "text" });
    addText(c.subtitle, { entity: "info-cards", id: c.id, field: "subtitle", kind: "text" });
    addText(c.body, { entity: "info-cards", id: c.id, field: "body", kind: "text" });
    addImg(c.imageUrl, { entity: "info-cards", id: c.id, field: "imageUrl", kind: "image" });
  }
  for (const t of data.timeline) {
    addText(t.year, { entity: "timeline", id: t.id, field: "year", kind: "text" });
    addText(t.title, { entity: "timeline", id: t.id, field: "title", kind: "text" });
    addText(t.description, { entity: "timeline", id: t.id, field: "description", kind: "text" });
    addText(t.highlight, { entity: "timeline", id: t.id, field: "highlight", kind: "text" });
  }
  for (const o of data.offers) {
    addText(o.title, { entity: "offers", id: o.id, field: "title", kind: "text" });
    addText(o.body, { entity: "offers", id: o.id, field: "body", kind: "text" });
    addText(o.badge, { entity: "offers", id: o.id, field: "badge", kind: "text" });
  }
  for (const b of data.branches) {
    addText(b.name, { entity: "branches", id: b.id, field: "name", kind: "text" });
    addText(b.address, { entity: "branches", id: b.id, field: "address", kind: "text" });
    addText(b.phones, { entity: "branches", id: b.id, field: "phones", kind: "text" });
    addText(b.city, { entity: "branches", id: b.id, field: "city", kind: "text" });
    addText(b.hours, { entity: "branches", id: b.id, field: "hours", kind: "text" });
  }
  for (const s of data.subBrands) {
    addText(s.name, { entity: "sub-brands", id: s.id, field: "name", kind: "text" });
    addText(s.tagline, { entity: "sub-brands", id: s.id, field: "tagline", kind: "text" });
    addText(s.description, { entity: "sub-brands", id: s.id, field: "description", kind: "text" });
    addImg(s.imageUrl, { entity: "sub-brands", id: s.id, field: "imageUrl", kind: "image" });
  }
  for (const f of data.faqs) {
    addText(f.question, { entity: "faqs", id: f.id, field: "question", kind: "text" });
    addText(f.answer, { entity: "faqs", id: f.id, field: "answer", kind: "text" });
  }
  for (const t of data.testimonials) {
    addText(t.name, { entity: "testimonials", id: t.id, field: "name", kind: "text" });
    addText(t.role, { entity: "testimonials", id: t.id, field: "role", kind: "text" });
    addText(t.quote, { entity: "testimonials", id: t.id, field: "quote", kind: "text" });
    addImg(t.avatar, { entity: "testimonials", id: t.id, field: "avatar", kind: "image" });
  }
  return { textMap, imgMap };
}

/** Inline-formatting tags — if an element's children are all these, we
 *  still DON'T tag the parent (we tag the individual children instead) so
 *  each child's color is preserved when edited. */
const INLINE_TAGS = new Set([
  "SPAN", "EM", "STRONG", "B", "I", "A", "MARK", "SMALL", "SUP", "SUB", "BR", "WBR", "U", "ABBR", "CITE", "Q",
]);

function isLeafishText(el: Element): boolean {
  // ONLY pure text leaves — elements with NO element children at all.
  // This ensures each tagged element keeps its own color when edited.
  // Multi-colored parents (e.g. "Original" bronze + "Only" green) are NOT
  // tagged as a whole; instead, their individual child spans get tagged
  // separately, each preserving its own color.
  if (el.childElementCount === 0) return true;
  return false;
}

/** Elements never made editable as TEXT. A and BUTTON are intentionally
 *  NOT here — in edit mode they're made contentEditable so their text
 *  (nav links, button captions) can be edited; a click interceptor
 *  prevents navigation/click while editing. */
const SKIP_TAGS = new Set([
  "SCRIPT", "STYLE", "INPUT", "TEXTAREA", "SELECT", "OPTION",
  "NOSCRIPT", "HEAD", "TITLE", "META", "LINK", "BR", "HR",
  "VIDEO", "AUDIO", "SVG", "CANVAS", "IFRAME",
]);

// ════════════════════════════════════════════════════════════════════
//  Save (PUT) to the existing CRUD API
// ════════════════════════════════════════════════════════════════════

async function saveField(
  entity: EntitySlug,
  id: string,
  field: string,
  value: string | number | boolean,
): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/${entity}?pw=${ADMIN_PASSWORD}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: value }),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Save failed (${res.status})`);
    }
    return true;
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Save failed");
    return false;
  }
}

async function createEntity(entity: EntitySlug, data: Record<string, unknown>): Promise<unknown | null> {
  try {
    const res = await fetch(`/api/admin/${entity}?pw=${ADMIN_PASSWORD}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Create failed (${res.status})`);
    }
    return await res.json();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Create failed");
    return null;
  }
}

// ════════════════════════════════════════════════════════════════════
//  Field schemas for the Add-Entity modal
// ════════════════════════════════════════════════════════════════════

const ADD_SCHEMAS: Record<EntitySlug, FieldDef[]> = {
  products: [
    { name: "name", label: "Product Name", type: "text", required: true, placeholder: "e.g. Samsung Galaxy A55" },
    { name: "price", label: "Price (ETB)", type: "number", required: true, placeholder: "e.g. 35000" },
    { name: "oldPrice", label: "Old Price (ETB, optional)", type: "number", placeholder: "e.g. 40000" },
    { name: "brand", label: "Brand", type: "text", placeholder: "e.g. Samsung" },
    { name: "category", label: "Category", type: "select", options: ["mobile", "computer", "premium", "accessory", "creator", "gaming"], default: "mobile" },
    { name: "subBrand", label: "Sub-Brand", type: "text", placeholder: "Hey Mobile / Hey Computer / Hey Premium" },
    { name: "description", label: "Description", type: "textarea", placeholder: "Short product description…" },
    { name: "features", label: "Features (one per line)", type: "textarea", placeholder: "Genuine warranty\nOriginal battery\n…" },
    { name: "image", label: "Product Image", type: "image" },
    { name: "inStock", label: "In Stock", type: "toggle", default: true },
    { name: "featured", label: "Featured on home", type: "toggle", default: false },
  ],
  videos: [
    { name: "title", label: "Video Title", type: "text", required: true, placeholder: "e.g. Unboxing the Hey X1" },
    { name: "platform", label: "Platform", type: "select", options: ["tiktok", "instagram", "facebook", "youtube"], default: "tiktok" },
    { name: "externalUrl", label: "Video Link (URL)", type: "text", required: true, placeholder: "https://tiktok.com/…" },
    { name: "description", label: "Description", type: "textarea" },
    { name: "thumbnail", label: "Thumbnail (optional)", type: "image" },
    { name: "featured", label: "Featured", type: "toggle", default: false },
  ],
  gallery: [
    { name: "title", label: "Title (optional)", type: "text" },
    { name: "url", label: "Image", type: "image", required: true },
    { name: "category", label: "Category", type: "select", options: ["product", "event", "store", "lifestyle"], default: "product" },
    { name: "description", label: "Caption (optional)", type: "textarea" },
  ],
  timeline: [
    { name: "year", label: "Year / Period", type: "text", required: true, placeholder: "e.g. 2025" },
    { name: "title", label: "Milestone Title", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "highlight", label: "Highlight (optional)", type: "text", placeholder: "e.g. 10,000 happy customers" },
    { name: "imageUrl", label: "Image (optional)", type: "image" },
  ],
  offers: [
    { name: "title", label: "Offer Title", type: "text", required: true },
    { name: "body", label: "Body", type: "textarea" },
    { name: "badge", label: "Badge (e.g. -20%, NEW)", type: "text" },
    { name: "accent", label: "Accent", type: "select", options: ["bronze", "ivory", "stone", "carbon", "leather", "marble"], default: "bronze" },
  ],
  branches: [
    { name: "name", label: "Branch / Store Name", type: "text", required: true },
    { name: "kind", label: "Kind", type: "select", options: ["head-office", "storefront", "overflow"], default: "storefront" },
    { name: "address", label: "Address", type: "text", required: true },
    { name: "phones", label: "Phones (comma separated)", type: "text", placeholder: "+251 911 000 000, +251 922 000 000" },
    { name: "city", label: "City", type: "text", default: "Addis Ababa" },
    { name: "hours", label: "Opening Hours", type: "text", placeholder: "Mon–Sat 9:00–20:00" },
    { name: "emails", label: "Emails (comma separated)", type: "text" },
    { name: "telegram", label: "Telegram URL", type: "text" },
  ],
  "sub-brands": [
    { name: "key", label: "Unique Key", type: "text", required: true, placeholder: "hey-mobile" },
    { name: "name", label: "Brand Name", type: "text", required: true, placeholder: "Hey Mobile" },
    { name: "tagline", label: "Tagline", type: "text" },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "imageUrl", label: "Brand Image (optional)", type: "image" },
    { name: "accent", label: "Accent", type: "select", options: ["bronze", "ivory", "stone", "carbon", "leather", "marble"], default: "bronze" },
  ],
  faqs: [
    { name: "question", label: "Question", type: "text", required: true },
    { name: "answer", label: "Answer", type: "textarea", required: true },
    { name: "category", label: "Category", type: "text", default: "general" },
  ],
  testimonials: [
    { name: "name", label: "Customer Name", type: "text", required: true },
    { name: "role", label: "Role (optional)", type: "text", placeholder: "e.g. Photographer" },
    { name: "quote", label: "Quote", type: "textarea", required: true },
    { name: "rating", label: "Rating (1–5)", type: "number", default: 5 },
    { name: "avatar", label: "Avatar (optional)", type: "image" },
  ],
  "info-cards": [
    { name: "type", label: "Card Type", type: "select", options: ["sponsor", "product-info", "announcement", "promo", "guide", "warranty", "financing", "collection", "brand"], default: "announcement" },
    { name: "title", label: "Title", type: "text", required: true },
    { name: "subtitle", label: "Subtitle (optional)", type: "text" },
    { name: "body", label: "Body", type: "textarea", required: true },
    { name: "imageUrl", label: "Image (optional)", type: "image" },
    { name: "accent", label: "Accent", type: "select", options: ["bronze", "ivory", "stone", "carbon", "leather", "marble"], default: "bronze" },
  ],
};

// ════════════════════════════════════════════════════════════════════
//  Component
// ════════════════════════════════════════════════════════════════════

export function LiveEditOverlay({ data, onRefresh }: { data: Data; onRefresh?: () => void }) {
  const [authed, setAuthed] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  // ── Text overrides (v2 — UID-based, element-specific) ──────────────
  //    overridesRef: uid → { original, replacement }  (uid = element path)
  //    Storing the TRUE original (not the current text) ensures re-edits
  //    always save with the correct original → no stale data, proper
  //    restore-on-revert. Each element instance is independent.
  const overridesRef = useRef<Map<string, { original: string; replacement: string }>>(new Map());
  const [overridesVersion, setOverridesVersion] = useState(0);

  const reloadOverrides = useCallback(() => {
    setOverridesVersion((v) => v + 1);
  }, []);

  // Apply overrides to the DOM — UID-based (element-specific).
  // Walks elements, computes uid, applies replacement if one exists for
  // that uid. Each element has a UNIQUE uid → only that specific element
  // changes, never other elements with the same text.
  const applyOverrides = useCallback(() => {
    if (typeof document === "undefined") return;
    const map = overridesRef.current;
    if (map.size === 0) return;
    // Walk all elements, compute uid, apply replacement to text leaves.
    const all = document.querySelectorAll("*");
    for (const el of all) {
      if (el.closest("[data-hey-overlay]")) continue;
      if (el.closest("[data-hey-admin-panel]")) continue;
      if (el.isContentEditable) continue;
      if (el.childElementCount > 0) continue;
      const uid = el.getAttribute("data-hey-uid") || computeUid(el);
      const ov = map.get(uid);
      if (ov && ov.replacement && el.textContent !== ov.replacement) {
        el.textContent = ov.replacement;
      }
    }
  }, []);

  // Fetch overrides (initial + after each save).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    fetch("/api/text-overrides", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((json: { items?: Array<{ uid: string; original: string; replacement: string }> }) => {
        if (cancelled) return;
        const m = new Map<string, { original: string; replacement: string }>();
        for (const it of json.items ?? []) {
          if (it.uid && it.replacement) {
            m.set(it.uid, { original: it.original ?? "", replacement: it.replacement });
          }
        }
        overridesRef.current = m;
        applyOverrides();
      })
      .catch(() => { /* non-fatal */ });
    return () => { cancelled = true; };
  }, [overridesVersion, applyOverrides]);

  // Apply on mount + after save + on a slow interval (NOT on mutations —
  // the mutation observer caused the loop). The 3s interval catches
  // React re-renders without creating a feedback loop.
  useEffect(() => {
    const run = () => {
      if (overridesRef.current.size === 0) return;
      applyOverrides();
    };
    run();
    const iv = window.setInterval(run, 3000);
    return () => window.clearInterval(iv);
  }, [applyOverrides, overridesVersion]);

  // Restore session on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
     
    setAuthed(sessionStorage.getItem(SESSION_KEY) === "true");
  }, []);

  const enterEditMode = useCallback(() => {
    setEditMode(true);
    toast.success("Live Edit Mode ON — click any word to edit");
  }, []);

  const exitEditMode = useCallback(() => {
    setEditMode(false);
    toast("Exited Live Edit Mode");
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
    setEditMode(false);
    setPwOpen(false);
    toast("Logged out of Live Edit");
  }, []);

  const onTripleTap = useCallback(() => {
    if (authed) {
      enterEditMode();
    } else {
      setPwOpen(true);
    }
  }, [authed, enterEditMode]);

  return (
    <>
      <HiddenTripleTapTrigger onTrigger={onTripleTap} editMode={editMode} />
      <PasswordModal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        onSuccess={() => {
          sessionStorage.setItem(SESSION_KEY, "true");
          setAuthed(true);
          setPwOpen(false);
          enterEditMode();
        }}
      />
      <AnimatePresence>
        {editMode && authed && (
          <EditModeLayer
            data={data}
            overridesRef={overridesRef}
            onRefresh={onRefresh}
            onOverridesChanged={reloadOverrides}
            onExit={exitEditMode}
            onLogout={logout}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Triple-tap trigger — attaches to the YEAR inside the footer's
//  "Sheet · © YYYY · 01 / 01" cell. Tapping the year 3× within 2.5s
//  opens the password modal. No invisible button anywhere; the trigger
//  IS the year digit in the footer.
//
//  This component does NOT modify the Footer. It scans the DOM at
//  runtime for the cell whose text matches `/©\s*\d{4}\s*·\s*01\s*\/\s*01/`
//  and wraps the 4-digit year in a tappable <span>. The year still
//  renders exactly as before — only its inner digits become the trigger.
// ════════════════════════════════════════════════════════════════════

function HiddenTripleTapTrigger({
  onTrigger,
  editMode,
}: {
  onTrigger: () => void;
  editMode: boolean;
}) {
  const tapsRef = useRef<number[]>([]);

  const handle = useCallback(() => {
    if (editMode) return; // already editing — trigger inactive
    const now = Date.now();
    tapsRef.current = tapsRef.current.filter((t) => now - t < 2500);
    tapsRef.current.push(now);
    if (tapsRef.current.length >= 3) {
      tapsRef.current = [];
      onTrigger();
    }
  }, [editMode, onTrigger]);

  // Scan the DOM for the footer "Sheet" cell and wrap the year in a
  // tappable span. Re-runs periodically (the footer is always present,
  // but this survives any re-render / route change).
  useEffect(() => {
    if (typeof document === "undefined") return;

    const attach = () => {
      // Find the cell containing "© YYYY · 01 / 01"
      const candidates = document.querySelectorAll("footer span, footer div");
      let target: HTMLElement | null = null;
      candidates.forEach((el) => {
        if (target) return;
        const txt = el.textContent || "";
        // Match: © 2026 · 01 / 01  (whitespace tolerant)
        if (/©\s*\d{4}\s*·\s*01\s*\/\s*01/.test(txt) && el.childElementCount === 0) {
          target = el as HTMLElement;
        }
      });
      if (!target) return;
      // Already wrapped? skip.
      if (target.querySelector('[data-hey-overlay="trigger"]')) return;
      // Skip if currently in edit mode (don't compete with inline editing).
      if (document.querySelector('[data-hey-overlay="frame"]')) return;

      const text = target.textContent || "";
      const yearMatch = text.match(/(\d{4})/);
      if (!yearMatch) return;
      const year = yearMatch[1];
      const idx = text.indexOf(year);
      if (idx < 0) return;

      const before = text.slice(0, idx);
      const after = text.slice(idx + year.length);

      // Build: <span>before</span><button data-hey-overlay="trigger">year</button><span>after</span>
      target.textContent = "";
      const spanBefore = document.createElement("span");
      spanBefore.textContent = before;
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.textContent = year;
      trigger.setAttribute("data-hey-overlay", "trigger");
      trigger.setAttribute("aria-label", ".");
      trigger.setAttribute("tabindex", "-1");
      // Looks identical to surrounding text — no visual cue.
      trigger.style.cssText =
        "appearance:none;background:transparent;border:none;padding:0;margin:0;" +
        "font:inherit;color:inherit;letter-spacing:inherit;cursor:default;" +
        "display:inline;line-height:inherit;outline:none;";

      const spanAfter = document.createElement("span");
      spanAfter.textContent = after;

      target.appendChild(spanBefore);
      target.appendChild(trigger);
      target.appendChild(spanAfter);
    };

    // Run on mount + periodically until the footer is present.
    attach();
    const iv = window.setInterval(attach, 1500);
    const mo = new MutationObserver(() => attach());
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearInterval(iv);
      mo.disconnect();
    };
  }, []);

  // The click handler is attached at the document level (delegation) so
  // it works even after we re-wrap the year on each scan.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el || el.getAttribute?.("data-hey-overlay") !== "trigger") return;
      handle();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [handle]);

  // Render nothing — the trigger lives in the footer, injected by the
  // effect above. This component is purely behavioral.
  return null;
}

// ════════════════════════════════════════════════════════════════════
//  Password modal
// ════════════════════════════════════════════════════════════════════

function PasswordModal({
  open, onClose, onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(false);

  const submit = useCallback(() => {
    if (pw === ADMIN_PASSWORD) {
      setErr(false);
      setPw("");
      onSuccess();
    } else {
      setErr(true);
    }
  }, [pw, onSuccess]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 backdrop-blur-md"
          onClick={onClose}
          data-hey-overlay="password"
        >
          <motion.div
            initial={{ scale: 0.92, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.92, y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-[90%] max-w-md overflow-hidden rounded-2xl border border-border bg-background grain shadow-2xl"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bronze/60 to-transparent" />
            <button onClick={onClose} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
            <div className="px-7 py-9">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-bronze/30 bg-bronze/10">
                  <Lock className="h-5 w-5 text-bronze" />
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] uppercase tracking-[0.35em] text-bronze">Live Edit Mode</div>
                  <div className="font-display text-xl text-foreground">Enter Password</div>
                </div>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">
                Enter the admin password to unlock full inline editing of the website.
              </p>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  value={pw}
                  autoFocus
                  onChange={(e) => { setPw(e.target.value); setErr(false); }}
                  onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
                  className={`w-full rounded-lg border bg-card/40 px-4 py-3 pr-11 font-mono text-sm text-foreground outline-none ${
                    err ? "border-red-500/60" : "border-border focus:border-bronze/50"
                  }`}
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {err && <div className="mt-2 font-mono text-[0.65rem] uppercase tracking-widest text-red-400">Incorrect password</div>}
              <button onClick={submit} className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-bronze py-3 font-mono text-[0.65rem] uppercase tracking-[0.3em] text-white hover:opacity-90">
                <ShieldCheck className="h-4 w-4" /> Unlock Live Edit
              </button>
              <p className="mt-4 text-center font-mono text-[0.55rem] uppercase tracking-[0.25em] text-muted-foreground/50">
                ONE Mobile · Authorized personnel only
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Edit Mode Layer — tags the DOM, handles inline save, image edit,
//  and renders the floating toolbar + add-entity modals.
// ════════════════════════════════════════════════════════════════════

function EditModeLayer({
  data, overridesRef, onRefresh, onOverridesChanged, onExit, onLogout,
}: {
  data: Data;
  overridesRef: React.RefObject<Map<string, string>>;
  onRefresh?: () => void;
  onOverridesChanged?: () => void;
  onExit: () => void;
  onLogout: () => void;
}) {
  // Injected CSS for editable hover/focus rings + image badges.
  // Kept inline (not in globals.css) so we touch ZERO existing files.
  useEffect(() => {
    const css = `
      [data-hey-edit][data-hey-kind="text"],
      [data-hey-edit][data-hey-kind="number"] {
        outline: 1px dashed transparent;
        outline-offset: 3px;
        transition: outline-color .12s ease, background-color .12s ease;
        cursor: text;
        border-radius: 3px;
      }
      [data-hey-edit][data-hey-kind="text"]:hover,
      [data-hey-edit][data-hey-kind="number"]:hover {
        outline-color: oklch(0.78 0.15 84 / 0.85);
        background-color: oklch(0.78 0.15 84 / 0.07);
      }
      [data-hey-edit][data-hey-kind="text"]:focus,
      [data-hey-edit][data-hey-kind="number"]:focus {
        outline-color: oklch(0.75 0.15 84);
        background-color: oklch(0.78 0.15 84 / 0.12);
      }
      [data-hey-edit][data-hey-kind="image"] {
        outline: 2px dashed transparent;
        outline-offset: 2px;
        transition: outline-color .12s ease;
        cursor: pointer;
        position: relative;
      }
      [data-hey-edit][data-hey-kind="image"]:hover {
        outline-color: oklch(0.78 0.15 84 / 0.9);
      }
      /* tiny floating pencil badge on images in edit mode */
      [data-hey-edit][data-hey-kind="image"]::after {
        content: "";
      }
      .hey-le-badge {
        position: absolute;
        z-index: 999;
        pointer-events: none;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 3px 6px;
        border-radius: 6px;
        background: oklch(0.75 0.15 84);
        color: #1a1208;
        font: 600 9px/1 ui-monospace, monospace;
        letter-spacing: .08em;
        text-transform: uppercase;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0,0,0,.4);
      }
      /* page-wide subtle "editing" frame */
      .hey-le-frame {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 80;
        box-shadow: inset 0 0 0 2px oklch(0.78 0.15 84 / 0.0);
        transition: box-shadow .3s ease;
      }
      .hey-le-frame.on {
        box-shadow: inset 0 0 0 2px oklch(0.78 0.15 84 / 0.35);
      }
      /* DIRTY elements (edited but not yet saved) — orange dashed outline */
      [data-hey-dirty="1"] {
        outline: 2px dashed oklch(0.65 0.15 340) !important;
        outline-offset: 2px;
        background-color: oklch(0.65 0.15 340 / 0.08);
      }
      [data-hey-dirty="1"]:focus {
        outline-color: oklch(0.65 0.15 340) !important;
      }
    `;
    const style = document.createElement("style");
    style.setAttribute("data-hey-live-edit", "");
    style.textContent = css;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, []);

  const sigs = useMemo(() => buildSignatures(data), [data]);

  // ── Tag the DOM: walk elements, attach data-hey-edit attributes ──
  const tagDom = useCallback(() => {
    if (typeof document === "undefined") return;
    const root = document.body;
    // We re-walk on each call. First, clear old tags from elements no longer
    // matching (cheap: remove the attribute; the map lookup is the source
    // of truth). To keep it simple and fast, we tag fresh each pass; elements
    // that were tagged but no longer match will simply be re-tagged next
    // pass if they match again, or left with a stale attribute. We sweep
    // stale attributes periodically.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        const el = node as Element;
        // Skip inside our overlay + admin panel + script/style.
        if (el.closest("[data-hey-overlay]")) return NodeFilter.FILTER_REJECT;
        if (el.closest("[data-hey-admin-panel]")) return NodeFilter.FILTER_REJECT;
        const tag = el.tagName;
        if (SKIP_TAGS.has(tag)) return NodeFilter.FILTER_REJECT;
        if (el.getAttribute("contenteditable") === "true" &&
            !el.hasAttribute("data-hey-edit")) {
          // pre-existing editable (ContactSection) — leave alone
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textEls: Element[] = [];
    const mixedEls: Element[] = []; // elements with BOTH text + element children
    let n: Node | null;
    while ((n = walker.nextNode())) {
      const el = n as Element;
      if (el.tagName === "IMG") continue;
      if (isLeafishText(el)) {
        textEls.push(el);
      } else {
        // Check for loose text nodes (text directly inside an element
        // that also has element children). We'll wrap those in transparent
        // spans so they become individually editable while inheriting the
        // parent's color.
        let hasText = false;
        let hasElement = false;
        for (const child of el.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) {
            if ((child.textContent || "").trim().length > 1) hasText = true;
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            hasElement = true;
          }
        }
        if (hasText && hasElement) mixedEls.push(el);
      }
    }

    // Wrap loose text nodes in mixed-content elements so they become
    // individually editable. Each wrapper span inherits the parent's
    // color (color: inherit), so editing preserves the original color.
    // Guarded by data-hey-wrap to avoid double-wrapping.
    for (const parent of mixedEls) {
      if (document.activeElement === parent) continue;
      const looseTexts: Text[] = [];
      for (const child of parent.childNodes) {
        if (child.nodeType === Node.TEXT_NODE &&
            (child.textContent || "").trim().length > 1) {
          looseTexts.push(child as Text);
        }
      }
      for (const textNode of looseTexts) {
        // Already inside a wrapper? skip.
        if (textNode.parentElement?.hasAttribute("data-hey-wrap")) continue;
        const span = document.createElement("span");
        span.setAttribute("data-hey-wrap", "1");
        span.style.cssText = "color:inherit;display:inline;";
        parent.insertBefore(span, textNode);
        span.appendChild(textNode);
        textEls.push(span);
      }
    }

    // Tag text fields — make EVERY text leaf editable.
    //   • DB-matched text → data-hey-entity/id/field (saves to /api/admin/[entity])
    //   • Non-DB text    → data-hey-save="override" (saves to /api/text-overrides)
    //     so even hardcoded JSX labels ("HEY Electronics", section titles, nav
    //     links, button captions…) become editable.
    for (const el of textEls) {
      const text = normalize(el.textContent);
      if (text.length < 2) continue;

      // Skip elements that are already being edited (have focus) — don't
      // disrupt the user's in-progress edit.
      if (document.activeElement === el) continue;

      const target = sigs.textMap.get(text);
      if (target) {
        // ── DB-backed text ──
        if (el.getAttribute("data-hey-edit") !== "1" ||
            el.getAttribute("data-hey-save") === "override") {
          el.setAttribute("data-hey-edit", "1");
          el.setAttribute("data-hey-entity", target.entity);
          el.setAttribute("data-hey-id", target.id);
          el.setAttribute("data-hey-field", target.field);
          el.setAttribute("data-hey-kind", target.kind);
          el.setAttribute("data-hey-orig", text);
          el.removeAttribute("data-hey-save");
          el.setAttribute("contenteditable", "plaintext-only");
          el.setAttribute("spellcheck", "false");
          el.setAttribute("suppressContentEditableWarning", "true");
        }
      } else {
        // ── Non-DB text → universal override-editable (UID-based) ──
        // Each element gets a unique data-hey-uid (element path). Overrides
        // are keyed by uid, so editing "Original" in the nav does NOT change
        // "Original" in the hero — only THIS specific element.
        // If already tagged, skip (preserve data-hey-orig + data-hey-uid).
        if (el.getAttribute("data-hey-edit") === "1" &&
            el.getAttribute("data-hey-save") === "override") {
          if (!el.hasAttribute("data-hey-uid")) {
            el.setAttribute("data-hey-uid", computeUid(el));
          }
          continue;
        }
        if (el.getAttribute("data-hey-entity")) continue;
        el.setAttribute("data-hey-edit", "1");
        el.setAttribute("data-hey-kind", "text");
        el.setAttribute("data-hey-save", "override");
        const uid = computeUid(el);
        el.setAttribute("data-hey-uid", uid);
        // ── Set data-hey-orig to the TRUE original ──
        // If an override exists for this uid, the TRUE original is stored
        // in the override map. Otherwise, the original is the current text.
        // This ensures re-edits always save with the correct original →
        // no stale data, proper restore-on-revert.
        const existingOv = overridesRef.current.get(uid);
        const trueOrig = existingOv?.original || text;
        el.setAttribute("data-hey-orig", trueOrig);
        el.setAttribute("contenteditable", "plaintext-only");
        el.setAttribute("spellcheck", "false");
        el.setAttribute("suppressContentEditableWarning", "true");
      }
    }

    // Tag images — direct scan catches imgs inside links/buttons too.
    const allImgs = document.querySelectorAll("img");
    for (const el of allImgs) {
      if (el.closest("[data-hey-overlay]") || el.closest("[data-hey-admin-panel]")) continue;
      const src = el.getAttribute("src");
      const target = src ? sigs.imgMap.get(normalizeSrc(src)) : undefined;
      if (target) {
        el.setAttribute("data-hey-edit", "1");
        el.setAttribute("data-hey-entity", target.entity);
        el.setAttribute("data-hey-id", target.id);
        el.setAttribute("data-hey-field", target.field);
        el.setAttribute("data-hey-kind", "image");
      } else if (el.getAttribute("data-hey-edit") === "1" && !el.hasAttribute("data-hey-locked")) {
        el.removeAttribute("data-hey-edit");
        el.removeAttribute("data-hey-entity");
        el.removeAttribute("data-hey-id");
        el.removeAttribute("data-hey-field");
        el.removeAttribute("data-hey-kind");
      }
    }
  }, [sigs, overridesRef]);

  // Initial tag + re-tag on DOM changes + interval.
  // Debounced: tagDom modifies the DOM (wraps text nodes), which triggers
  // the MutationObserver → would re-call tagDom. Debounce prevents this
  // loop from running too often.
  const taggingRef = useRef(false);
  useEffect(() => {
    const run = () => {
      if (taggingRef.current) return;
      taggingRef.current = true;
      try { tagDom(); } finally { taggingRef.current = false; }
    };
    let pending: number | undefined;
    const schedule = () => {
      if (pending != null) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        run();
      }, 100);
    };
    run();
    const mo = new MutationObserver(() => schedule());
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    const iv = window.setInterval(run, 1500);
    return () => {
      mo.disconnect();
      window.clearInterval(iv);
      if (pending != null) window.clearTimeout(pending);
    };
  }, [tagDom]);

  // ── Dirty tracking (MANUAL SAVE — no auto-save on blur) ────────────
  //  When the user edits a word and clicks away (blur), the element is
  //  marked dirty (data-hey-dirty="1") + the live override map is updated
  //  (so the new text stays on screen). But NO API call is made.
  //  The user must click the "Save" button in the toolbar to persist.
  //  This eliminates loops (no blur-triggered save → no re-apply → no loop).
  const [dirtyCount, setDirtyCount] = useState(0);

  useEffect(() => {
    const onFocusOut = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!el || el.getAttribute("data-hey-edit") !== "1") return;

      const kind = el.getAttribute("data-hey-kind");
      let value: string | number = (el.textContent || "").replace(/\u00a0/g, " ").trim();
      if (kind === "number") {
        const n = parseNumber(value);
        if (n == null) return; // invalid — don't mark dirty
        value = n;
      }

      const orig = (el.getAttribute("data-hey-orig") || "").trim();
      const curStr = String(value);

      // Determine the "displayed value" (what was shown before the user
      // edited). For override elements, that's the override's current
      // replacement (or the original if no override exists).
      const uid = el.getAttribute("data-hey-uid");
      const existingOv = uid ? overridesRef.current.get(uid) : undefined;
      const displayedValue = existingOv?.replacement ?? orig;

      // Only mark dirty if the text actually CHANGED from what was displayed.
      // This prevents marking dirty when the user just clicks + blurs without
      // typing. If curStr === orig (restored to original), still mark dirty
      // so saveAll can DELETE the existing override.
      if (curStr === displayedValue && !el.hasAttribute("data-hey-dirty")) {
        return; // no change — don't mark dirty
      }

      if (!el.hasAttribute("data-hey-dirty")) {
        el.setAttribute("data-hey-dirty", "1");
        setDirtyCount((c) => c + 1);
      }

      // For override elements: update the live map so the text stays on
      // screen (survives React re-renders via the 3s interval). The API
      // is only called when the user clicks "Save".
      if (uid) {
        overridesRef.current.set(uid, {
          original: existingOv?.original || orig,
          replacement: curStr,
        });
      }
    };
    document.addEventListener("focusout", onFocusOut, true);
    return () => document.removeEventListener("focusout", onFocusOut, true);
  }, [overridesRef]);

  // ── Manual save all dirty elements ──────────────────────────────────
  const [saving, setSaving] = useState(false);
  const saveAll = useCallback(async () => {
    const dirtyEls = document.querySelectorAll('[data-hey-dirty="1"]');
    if (dirtyEls.length === 0) {
      toast("Nothing to save");
      return;
    }
    setSaving(true);
    let saved = 0;
    let failed = 0;

    for (const el of dirtyEls) {
      const kind = el.getAttribute("data-hey-kind");
      const entity = el.getAttribute("data-hey-entity") as EntitySlug | null;
      const id = el.getAttribute("data-hey-id");
      const field = el.getAttribute("data-hey-field");
      const saveMode = el.getAttribute("data-hey-save");
      const uid = el.getAttribute("data-hey-uid");
      const orig = (el.getAttribute("data-hey-orig") || "").trim();

      let value: string | number = (el.textContent || "").replace(/\u00a0/g, " ").trim();
      if (kind === "number") {
        const n = parseNumber(value);
        if (n == null) { failed++; continue; }
        value = n;
      }

      try {
        if (entity && id && field) {
          // DB-backed → save to /api/admin/[entity]
          const ok = await saveField(entity, id, field, value);
          if (ok) {
            saved++;
            el.removeAttribute("data-hey-dirty");
            el.setAttribute("data-hey-orig", String(value));
          } else {
            failed++;
          }
        } else if (saveMode === "override" && uid) {
          // Override → save to /api/text-overrides (uid-based)
          if (orig === String(value)) {
            // Restored to original → delete the override.
            await fetch(`/api/text-overrides?pw=${ADMIN_PASSWORD}`, {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ uid }),
            });
            overridesRef.current.delete(uid);
            saved++;
            el.removeAttribute("data-hey-dirty");
          } else {
            const res = await fetch(`/api/text-overrides?pw=${ADMIN_PASSWORD}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ uid, original: orig, replacement: String(value) }),
            });
            if (res.ok) {
              overridesRef.current.set(uid, { original: orig, replacement: String(value) });
              saved++;
              el.removeAttribute("data-hey-dirty");
            } else {
              failed++;
            }
          }
        }
      } catch {
        failed++;
      }
    }

    setSaving(false);
    setDirtyCount(0);
    if (failed === 0) {
      toast.success(`Saved ${saved} change${saved !== 1 ? "s" : ""}`);
    } else {
      toast.error(`${saved} saved, ${failed} failed`);
    }
    // Reload overrides + refresh data so changes reflect everywhere.
    onOverridesChanged?.();
    onRefresh?.();
  }, [onOverridesChanged, onRefresh, overridesRef]);

  // Enter = blur (commit the edit to dirty state).
  // Let multi-line use Shift+Enter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const el = e.target as HTMLElement | null;
      if (!el || el.getAttribute?.("data-hey-edit") !== "1") return;
      if (e.shiftKey) return; // allow newline
      e.preventDefault();
      (el as HTMLElement).blur();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);

  // ── Click interceptor: prevent A/BUTTON elements tagged as editable
  //    from navigating or firing while the user edits their text.
  //    Only active in edit mode. Lets the contentEditable focus normally.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      // If the clicked element (or its closest ancestor) is a tagged
      // editable A or BUTTON, swallow the default action so it doesn't
      // navigate away / submit. The contentEditable focus still works.
      const tagged = el.closest?.("[data-hey-edit='1']") as HTMLElement | null;
      if (!tagged) return;
      if (tagged.tagName === "A" || tagged.tagName === "BUTTON") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // ── Image click → open image editor ──
  const [imgEdit, setImgEdit] = useState<EditTarget | null>(null);
  const [imgRect, setImgRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement)?.closest?.("img[data-hey-edit='1']") as HTMLImageElement | null;
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      const entity = el.getAttribute("data-hey-entity") as EntitySlug;
      const id = el.getAttribute("data-hey-id") || "";
      const field = el.getAttribute("data-hey-field") || "image";
      setImgEdit({ entity, id, field, kind: "image" });
      setImgRect(el.getBoundingClientRect());
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // ── Add-entity modal state ──
  const [addEntity, setAddEntity] = useState<EntitySlug | null>(null);

  const refreshAndClose = useCallback(async (created: boolean, label: string) => {
    if (created) {
      toast.success(`${label} added`);
      onRefresh?.();
    }
    setAddEntity(null);
  }, [onRefresh]);

  return (
    <>
      {/* subtle editing frame */}
      <div className="hey-le-frame on" data-hey-overlay="frame" />

      {/* Top status pill */}
      <motion.div
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
        className="fixed left-1/2 top-1 z-[100] -translate-x-1/2"
        data-hey-overlay="status"
      >
        <div className="flex items-center gap-2 rounded-full border border-bronze/40 bg-background/90 px-4 py-1.5 shadow-lg backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bronze opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-bronze" />
          </span>
          <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-bronze">Live Edit</span>
          <span className="font-mono text-[0.5rem] uppercase tracking-[0.2em] text-muted-foreground">
            · click any text · Enter saves
          </span>
        </div>
      </motion.div>

      {/* Floating toolbar */}
      <FloatingToolbar
        onAdd={setAddEntity}
        onExit={onExit}
        onLogout={onLogout}
        onRetag={tagDom}
        onSave={saveAll}
        saving={saving}
        dirtyCount={dirtyCount}
      />

      {/* Image editor popover */}
      <ImageEditor
        target={imgEdit}
        rect={imgRect}
        onClose={() => { setImgEdit(null); setImgRect(null); }}
        onSaved={() => { onRefresh?.(); setImgEdit(null); setImgRect(null); }}
      />

      {/* Add-entity modal */}
      <AnimatePresence>
        {addEntity && (
          <AddEntityModal
            entity={addEntity}
            onClose={() => setAddEntity(null)}
            onCreated={(ok) => refreshAndClose(ok, addLabel(addEntity))}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Floating, draggable toolbar
// ════════════════════════════════════════════════════════════════════

type ToolDef = { entity: EntitySlug; label: string; icon: typeof Package };

const TOOLS: ToolDef[] = [
  { entity: "products", label: "Product", icon: Package },
  { entity: "videos", label: "Video", icon: Film },
  { entity: "gallery", label: "Image", icon: ImageIcon },
  { entity: "timeline", label: "Story", icon: Clock },
  { entity: "branches", label: "Store", icon: MapPin },
  { entity: "sub-brands", label: "Sub-Brand", icon: Layers },
  { entity: "offers", label: "Offer", icon: Tag },
  { entity: "info-cards", label: "Info Card", icon: CreditCard },
  { entity: "faqs", label: "FAQ", icon: HelpCircle },
  { entity: "testimonials", label: "Testimonial", icon: MessageSquare },
];

function addLabel(e: EntitySlug): string {
  return TOOLS.find((t) => t.entity === e)?.label ?? "Item";
}

function FloatingToolbar({
  onAdd, onExit, onLogout, onRetag, onSave, saving, dirtyCount,
}: {
  onAdd: (e: EntitySlug) => void;
  onExit: () => void;
  onLogout: () => void;
  onRetag: () => void;
  onSave: () => void;
  saving: boolean;
  dirtyCount: number;
}) {
  const [open, setOpen] = useState(true);
  const [pos, setPos] = useState({ x: 16, y: 80 });
  const dragRef = useRef<{ ox: number; oy: number; sx: number; sy: number } | null>(null);

  const onMouseDown = (e: React.MouseEvent) => {
    dragRef.current = { ox: pos.x, oy: pos.y, sx: e.clientX, sy: e.clientY };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 60, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(0, Math.min(window.innerHeight - 60, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Touch drag
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    dragRef.current = { ox: pos.x, oy: pos.y, sx: t.clientX, sy: t.clientY };
    const onMove = (ev: TouchEvent) => {
      const tt = ev.touches[0];
      if (!dragRef.current || !tt) return;
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 60, dragRef.current.ox + (tt.clientX - dragRef.current.sx))),
        y: Math.max(0, Math.min(window.innerHeight - 60, dragRef.current.oy + (tt.clientY - dragRef.current.sy))),
      });
    };
    const onEnd = () => {
      dragRef.current = null;
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      className="fixed z-[100] select-none"
      style={{ left: pos.x, top: pos.y }}
      data-hey-overlay="toolbar"
    >
      <div className="overflow-hidden rounded-2xl border border-border bg-background/95 shadow-2xl backdrop-blur-xl">
        {/* drag handle */}
        <div
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          className="flex cursor-grab items-center justify-between gap-2 border-b border-border bg-card/60 px-3 py-2 active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-bronze" />
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.25em] text-foreground">Edit Tools</span>
          </div>
          <button
            onClick={() => setOpen((o) => !o)}
            className="text-muted-foreground hover:text-foreground"
            aria-label={open ? "Collapse" : "Expand"}
          >
            {open ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex max-h-[60vh] w-[200px] flex-col overflow-y-auto p-2">
                <div className="mb-1 px-1 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-muted-foreground">
                  Add to page
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {TOOLS.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.entity}
                        onClick={() => onAdd(t.entity)}
                        className="flex items-center gap-1.5 rounded-md border border-border/60 bg-card/40 px-2 py-1.5 text-left text-[0.65rem] text-foreground transition-colors hover:border-bronze/50 hover:bg-bronze/10"
                      >
                        <Icon className="h-3 w-3 shrink-0 text-bronze" />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="my-2 h-px bg-border" />

                {/* ── SAVE button (manual save) ──
                    Shows dirty count (unsaved changes). Pulsing when > 0.
                    Clicking saves ALL dirty elements to the database. */}
                <button
                  onClick={onSave}
                  disabled={saving || dirtyCount === 0}
                  className={`mb-1 flex items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[0.65rem] font-semibold uppercase tracking-wider transition-all ${
                    dirtyCount > 0
                      ? "bg-[oklch(0.65_0.2_35)] text-white hover:bg-[oklch(0.6_0.2_35)] animate-pulse"
                      : "bg-muted/40 text-muted-foreground"
                  } disabled:opacity-50 disabled:animate-none`}
                >
                  <span className="flex items-center gap-2">
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    {saving ? "Saving…" : "Save Changes"}
                  </span>
                  {dirtyCount > 0 && !saving && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[0.5rem] text-[oklch(0.65_0.2_35)]">
                      {dirtyCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={onRetag}
                  className="mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.65rem] text-muted-foreground hover:bg-card/60 hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" /> Re-scan page
                </button>

                <div className="my-1 h-px bg-border" />

                <button
                  onClick={onExit}
                  className="mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.65rem] text-foreground hover:bg-card/60"
                >
                  <Settings className="h-3 w-3" /> Done Editing
                </button>
                <button
                  onClick={onLogout}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.65rem] text-red-400/80 hover:bg-red-500/10"
                >
                  <LogOut className="h-3 w-3" /> Log out
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Image editor popover — upload or paste URL
// ════════════════════════════════════════════════════════════════════

function ImageEditor({
  target, rect, onClose, onSaved,
}: {
  target: EditTarget | null;
  rect: DOMRect | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setUrl("");
  }, [target]);

  if (!target || !rect) return null;

  const save = async () => {
    if (!url.trim()) {
      toast.error("Upload an image or paste a URL");
      return;
    }
    setBusy(true);
    const ok = await saveField(target.entity, target.id, target.field, url.trim());
    setBusy(false);
    if (ok) {
      toast.success("Image updated");
      onSaved();
    }
  };

  const onFile = async (file: File) => {
    setBusy(true);
    try {
      const u = await uploadImage(file);
      setUrl(u);
      const ok = await saveField(target.entity, target.id, target.field, u);
      if (ok) {
        toast.success("Image updated");
        onSaved();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  // Position the popover near the image, clamped to viewport.
  const top = Math.min(rect.bottom + 8, window.innerHeight - 180);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - 320));

  return (
    <div
      className="fixed z-[120]"
      style={{ top, left }}
      data-hey-overlay="img-edit"
    >
      <motion.div
        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
        className="w-[300px] overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-2">
            <ImagePlus className="h-3.5 w-3.5 text-bronze" />
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.25em] text-foreground">
              {target.entity} · {target.field}
            </span>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-2 p-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/40 px-3 py-4 text-[0.7rem] text-muted-foreground hover:border-bronze/50 hover:text-bronze">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "Uploading…" : "Upload from device"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
              }}
            />
          </label>
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-border" />
            <span className="font-mono text-[0.5rem] uppercase tracking-widest text-muted-foreground/60">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <LinkIcon className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://…/image.jpg"
                className="w-full rounded-md border border-border bg-card/40 py-2 pl-8 pr-2 text-[0.7rem] text-foreground outline-none focus:border-bronze/50"
              />
            </div>
            <button
              onClick={save}
              disabled={busy}
              className="flex items-center gap-1 rounded-md bg-bronze px-3 py-2 text-[0.6rem] font-medium uppercase tracking-wider text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} Save
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Add-Entity modal — reusable, schema-driven
// ════════════════════════════════════════════════════════════════════

function AddEntityModal({
  entity, onClose, onCreated,
}: {
  entity: EntitySlug;
  onClose: () => void;
  onCreated: (ok: boolean) => void;
}) {
  const schema = ADD_SCHEMAS[entity];
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const v: Record<string, unknown> = {};
    for (const f of schema) {
      if (f.type === "toggle") v[f.name] = f.default ?? false;
      else if (f.default !== undefined) v[f.name] = f.default;
      else if (f.type === "select") v[f.name] = f.options?.[0] ?? "";
      else v[f.name] = "";
    }
    return v;
  });
  const [busy, setBusy] = useState(false);

  const set = (name: string, val: unknown) => setValues((s) => ({ ...s, [name]: val }));

  const submit = async () => {
    // Validate required + build a cleaned payload.
    const payload: Record<string, unknown> = {};
    for (const f of schema) {
      const raw = values[f.name];
      if (f.required && (raw === "" || raw === null || raw === undefined)) {
        toast.error(`"${f.label}" is required`);
        return;
      }
      if (f.type === "number") {
        // Empty optional numbers → omit (let DB default / null).
        if (raw === "" || raw === null || raw === undefined) continue;
        const n = typeof raw === "number" ? raw : Number(raw);
        if (!Number.isFinite(n)) {
          toast.error(`"${f.label}" must be a valid number`);
          return;
        }
        payload[f.name] = n;
      } else if (f.type === "toggle") {
        payload[f.name] = Boolean(raw);
      } else if (f.type === "select") {
        payload[f.name] = String(raw ?? "");
      } else {
        // text / textarea / image — drop empty strings for optional fields
        // so nullable DB columns don't receive "" (Prisma rejects "" for
        // Float / Int). Empty strings are fine for String columns, but
        // omitting is safest across all optional fields.
        if (raw === "" && !f.required) continue;
        payload[f.name] = String(raw ?? "");
      }
    }
    setBusy(true);
    const created = await createEntity(entity, payload);
    setBusy(false);
    onCreated(!!created);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
      data-hey-overlay="add-modal"
    >
      <motion.div
        initial={{ scale: 0.95, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.95, y: 16, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[88vh] w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bronze/60 to-transparent" />
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-bronze" />
            <span className="font-display text-base text-foreground">Add {addLabel(entity)}</span>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {schema.map((f) => (
              <FieldInput
                key={f.name}
                def={f}
                value={values[f.name]}
                onChange={(val) => set(f.name, val)}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-[0.7rem] uppercase tracking-wider text-muted-foreground hover:bg-card/60"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-bronze px-4 py-2 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {busy ? "Saving…" : "Add & Save"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function FieldInput({
  def, value, onChange,
}: {
  def: FieldDef;
  value: unknown;
  onChange: (val: unknown) => void;
}) {
  const labelEl = (
    <label className="mb-1 block font-mono text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground">
      {def.label}
      {def.required && <span className="ml-1 text-bronze">*</span>}
    </label>
  );

  const wrapperClass = def.type === "textarea" || def.type === "image" ? "sm:col-span-2" : "";

  if (def.type === "toggle") {
    return (
      <div className={wrapperClass}>
        {labelEl}
        <button
          type="button"
          onClick={() => onChange(!value)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[0.7rem] ${
            value ? "border-bronze/50 bg-bronze/15 text-bronze" : "border-border bg-card/40 text-muted-foreground"
          }`}
        >
          <span className={`h-4 w-7 rounded-full p-0.5 transition-colors ${value ? "bg-bronze" : "bg-muted"}`}>
            <span className={`block h-3 w-3 rounded-full bg-white transition-transform ${value ? "translate-x-3" : ""}`} />
          </span>
          {value ? "Yes" : "No"}
        </button>
      </div>
    );
  }

  if (def.type === "select") {
    return (
      <div className={wrapperClass}>
        {labelEl}
        <select
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-border bg-card/40 px-3 py-2 text-[0.75rem] text-foreground outline-none focus:border-bronze/50"
        >
          {def.options?.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>
    );
  }

  if (def.type === "textarea") {
    return (
      <div className={wrapperClass}>
        {labelEl}
        <textarea
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder={def.placeholder}
          rows={3}
          className="w-full rounded-lg border border-border bg-card/40 px-3 py-2 text-[0.75rem] text-foreground outline-none focus:border-bronze/50"
        />
      </div>
    );
  }

  if (def.type === "image") {
    return (
      <div className={wrapperClass}>
        {labelEl}
        <ImagePicker value={String(value ?? "")} onChange={onChange} />
      </div>
    );
  }

  // text | number
  return (
    <div className={wrapperClass}>
      {labelEl}
      <input
        type={def.type === "number" ? "number" : "text"}
        value={String(value ?? "")}
        onChange={(e) => onChange(def.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
        placeholder={def.placeholder}
        className="w-full rounded-lg border border-border bg-card/40 px-3 py-2 text-[0.75rem] text-foreground outline-none focus:border-bronze/50"
      />
    </div>
  );
}

function ImagePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File) => {
    setBusy(true);
    try {
      const u = await uploadImage(file);
      onChange(u);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card/40 p-2">
      {value && (
        <div className="mb-2 flex items-center gap-2">
          <img src={value} alt="" className="h-14 w-14 rounded-md border border-border object-cover" />
          <span className="truncate font-mono text-[0.55rem] text-muted-foreground">{value}</span>
          <button onClick={() => onChange("")} className="ml-auto text-muted-foreground hover:text-red-400">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-card/60 px-2 py-2 text-[0.65rem] text-muted-foreground hover:border-bronze/50 hover:text-bronze">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {busy ? "Uploading…" : "Upload"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
            }}
          />
        </label>
        <input
          type="url"
          value={value.startsWith("/uploads/") ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="or paste image URL"
          className="flex-1 rounded-md border border-border bg-card/60 px-2 py-2 text-[0.65rem] text-foreground outline-none focus:border-bronze/50"
        />
      </div>
    </div>
  );
}
