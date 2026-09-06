"use client";

/**
 * ONE Mobile — Backend Admin Panel (v2)
 *
 * Redesigned with:
 * - Sidebar navigation organized by category
 * - Search/filter within lists
 * - Export/download per section (JSON)
 * - More editable fields on every entity
 * - Better layout, easier access, easier control
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X, Plus, Pencil, Trash2, Save, ArrowLeft, Settings, ShieldCheck, Lock,
  Eye, EyeOff, Star, Image as ImageIcon, Download, Search, ChevronLeft,
  ChevronUp, ChevronDown,
  Package, Video, Image, Clock, Tag, MapPin, Layers, HelpCircle, MessageSquare,
  CreditCard, Palette, Phone, Globe, Boxes, FileText, Check, CheckCircle2, Upload, Loader2,
  GripVertical, RotateCcw, Mail, MessageCircle, Cloud, CloudOff, HardDrive,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor,
  useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, sortableKeyboardCoordinates, useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// ─── Auth ───────────────────────────────────────────────────────────
const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";
const SESSION_KEY = "hey-admin";

// ─── Upload storage status (Vercel Blob vs local disk) ──────────────
// GET /api/upload reports where uploads go. When the disk is read-only
// (serverless without BLOB_READ_WRITE_TOKEN) the console shows a warning
// badge and every image field explains the fix — BEFORE any upload fails.
type UploadStatus = {
  storage: "blob" | "local";
  writable: boolean;
  serverless: boolean;
  fix: string | null;
};

let uploadStatusCache: UploadStatus | null = null;
let uploadStatusPromise: Promise<UploadStatus | null> | null = null;

function fetchUploadStatus(): Promise<UploadStatus | null> {
  if (uploadStatusCache) return Promise.resolve(uploadStatusCache);
  if (!uploadStatusPromise) {
    uploadStatusPromise = fetch(`/api/upload?pw=${ADMIN_PASSWORD}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: UploadStatus | null) => {
        if (j) uploadStatusCache = j;
        return j;
      })
      .catch(() => null);
  }
  return uploadStatusPromise;
}

function useUploadStatus(): UploadStatus | null {
  const [status, setStatus] = useState<UploadStatus | null>(uploadStatusCache);
  useEffect(() => {
    if (uploadStatusCache) return;
    let alive = true;
    fetchUploadStatus().then((s) => { if (alive && s) setStatus(s); });
    return () => { alive = false; };
  }, []);
  return status;
}

/** Compact pill in the console header: where do uploads go? */
function StorageBadge() {
  const status = useUploadStatus();
  if (!status) return null;
  if (status.storage === "blob") {
    return (
      <span
        title="Uploads are stored in Vercel Blob (CDN) — permanent public URLs."
        className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-emerald-400 sm:inline-flex"
      >
        <Cloud className="h-3 w-3" aria-hidden /> Vercel Blob
      </span>
    );
  }
  if (!status.writable) {
    return (
      <span
        title={status.fix ?? "Connect a Vercel Blob store to enable uploads."}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-amber-400"
      >
        <CloudOff className="h-3 w-3" aria-hidden /> Uploads off
      </span>
    );
  }
  return (
    <span
      title="Uploads are saved to this server's disk (public/uploads) — development / self-hosting mode."
      className="hidden items-center gap-1.5 rounded-full border border-border bg-card/40 px-2.5 py-1 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-muted-foreground sm:inline-flex"
    >
      <HardDrive className="h-3 w-3" aria-hidden /> Local disk
    </span>
  );
}

// ─── Types ──────────────────────────────────────────────────────────
type EntitySlug =
  | "products" | "videos" | "gallery" | "timeline" | "offers"
  | "branches" | "sub-brands" | "faqs" | "testimonials" | "info-cards" | "settings"
  | "contact-links";

type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "boolean" | "select" | "color" | "image";
  options?: string[];
  default: string | number | boolean | null;
  required?: boolean;
  nullable?: boolean;
  full?: boolean;
  help?: string;
};

type EntityDef = {
  slug: EntitySlug;
  label: string;
  singular: string;
  icon: typeof Package;
  category: "Catalog" | "Content" | "Store" | "Appearance";
  fields: FieldDef[];
  listColumns: string[];
};

type AnyRecord = Record<string, unknown> & { id: string };

// ─── Entity schemas with MORE fields ────────────────────────────────
const ENTITIES: EntityDef[] = [
  {
    slug: "products", label: "Products", singular: "Product", icon: Package, category: "Catalog",
    listColumns: ["name", "brand", "category", "price", "featured", "inStock", "order"],
    fields: [
      { name: "name", label: "Product Name", type: "text", default: "", required: true, full: true },
      { name: "price", label: "Price (ETB)", type: "number", default: 0, required: true },
      { name: "oldPrice", label: "Old Price (for discounts)", type: "number", default: null, nullable: true, help: "Set a higher price to show a discount" },
      { name: "brand", label: "Brand", type: "text", default: "" },
      { name: "category", label: "Category", type: "select", default: "mobile", options: ["mobile", "computer", "premium", "accessory", "creator", "gaming"] },
      { name: "subBrand", label: "Sub-Brand", type: "select", default: "", options: ["", "Apple at ONE", "Samsung at ONE", "Gaming & Creators"] },
      { name: "currency", label: "Currency", type: "text", default: "ETB" },
      { name: "sku", label: "SKU / Product Code", type: "text", default: "" },
      { name: "condition", label: "Condition", type: "select", default: "New", options: ["New", "Refurbished", "Open Box", "Used"] },
      { name: "color", label: "Available Colors", type: "text", default: "", help: "e.g. Red, Blue, Black" },
      { name: "storage", label: "Storage Options", type: "text", default: "", help: "e.g. 64GB, 128GB, 256GB" },
      { name: "ram", label: "RAM", type: "text", default: "", help: "e.g. 8GB, 12GB" },
      { name: "stockQty", label: "Stock Quantity", type: "number", default: null, nullable: true },
      { name: "rating", label: "Rating (0-5)", type: "number", default: null, nullable: true },
      { name: "warranty", label: "Warranty Info", type: "text", default: "", full: true, help: "e.g. 1 year comprehensive" },
      { name: "phone", label: "Main Phone Number (Call-to-Buy)", type: "text", default: "", full: true, help: "Per-product sales phone, e.g. +251 91 973 3358. Leave empty to use the site-wide default." },
      { name: "telegram", label: "Instagram / Extra Link", type: "text", default: "", full: true, help: "Per-product quick-contact link, e.g. https://instagram.com/onemobileth. Leave empty to use the site-wide default." },
      { name: "image", label: "Main Image URL", type: "image", default: "", full: true },
      { name: "gallery", label: "Gallery Image URLs (comma separated)", type: "textarea", default: "", full: true },
      { name: "description", label: "Description", type: "textarea", default: "", full: true },
      { name: "features", label: "Features (one per line)", type: "textarea", default: "", full: true },
      { name: "tags", label: "Search Tags (comma separated)", type: "text", default: "", full: true, help: "Used by the search function" },
      { name: "featured", label: "Featured (show in marquee)", type: "boolean", default: false },
      { name: "inStock", label: "In Stock", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0, help: "Lower = appears first" },
    ],
  },
  {
    slug: "videos", label: "Videos", singular: "Video", icon: Video, category: "Catalog",
    listColumns: ["title", "platform", "duration", "views", "featured", "order"],
    fields: [
      { name: "title", label: "Video Title", type: "text", default: "", required: true, full: true },
      { name: "platform", label: "Platform", type: "select", default: "tiktok", options: ["tiktok", "instagram", "facebook", "youtube"] },
      { name: "externalUrl", label: "Video URL (links to original)", type: "text", default: "", required: true, full: true },
      { name: "thumbnail", label: "Thumbnail Image URL", type: "image", default: "", full: true },
      { name: "duration", label: "Duration (e.g. 0:42)", type: "text", default: "" },
      { name: "views", label: "View Count", type: "number", default: 0 },
      { name: "likes", label: "Like Count", type: "number", default: null, nullable: true },
      { name: "comments", label: "Comment Count", type: "number", default: null, nullable: true },
      { name: "shares", label: "Share Count", type: "number", default: null, nullable: true },
      { name: "creator", label: "Creator / Influencer", type: "text", default: "", full: true },
      { name: "description", label: "Description", type: "textarea", default: "", full: true },
      { name: "featured", label: "Featured (show first)", type: "boolean", default: false },
      { name: "active", label: "Active (visible)", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "gallery", label: "Gallery", singular: "Gallery Image", icon: Image, category: "Catalog",
    listColumns: ["title", "category", "featured", "order"],
    fields: [
      { name: "title", label: "Image Title", type: "text", default: "", full: true },
      { name: "url", label: "Image URL", type: "image", default: "", required: true, full: true },
      { name: "category", label: "Category", type: "select", default: "product", options: ["product", "event", "store", "lifestyle"] },
      { name: "description", label: "Description / Caption", type: "textarea", default: "", full: true },
      { name: "source", label: "Source / Credit", type: "text", default: "", full: true },
      { name: "width", label: "Width (px)", type: "number", default: null, nullable: true },
      { name: "height", label: "Height (px)", type: "number", default: null, nullable: true },
      { name: "featured", label: "Featured", type: "boolean", default: false },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "timeline", label: "Story Timeline", singular: "Timeline Entry", icon: Clock, category: "Content",
    listColumns: ["year", "title", "icon", "order"],
    fields: [
      { name: "year", label: "Year (e.g. 2023 or 2021-2022)", type: "text", default: "", required: true },
      { name: "title", label: "Milestone Title", type: "text", default: "", required: true, full: true },
      { name: "highlight", label: "Highlight Text (short summary)", type: "text", default: "", full: true },
      { name: "icon", label: "Icon", type: "select", default: "flag", options: ["flag", "megaphone", "globe", "crown", "sparkles"] },
      { name: "imageUrl", label: "Image URL for this milestone", type: "image", default: "", full: true },
      { name: "stats", label: "Key Stats / Numbers", type: "text", default: "", full: true, help: "e.g. 16,500+ subscribers" },
      { name: "description", label: "Full Description", type: "textarea", default: "", required: true, full: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "offers", label: "Offers & Deals", singular: "Offer", icon: Tag, category: "Content",
    listColumns: ["title", "badge", "accent", "active", "order"],
    fields: [
      { name: "title", label: "Offer Title", type: "text", default: "", required: true, full: true },
      { name: "body", label: "Offer Description", type: "textarea", default: "", full: true },
      { name: "badge", label: "Badge Text (e.g. -20%, NEW)", type: "text", default: "" },
      { name: "accent", label: "Color Theme", type: "select", default: "bronze", options: ["bronze", "ivory", "stone"] },
      { name: "curve", label: "Corner Curve (0-2)", type: "number", default: 1, help: "0=sharp, 2=very round" },
      { name: "tilt", label: "Tilt Angle (degrees)", type: "number", default: -8 },
      { name: "startText", label: "Start Date Text", type: "text", default: "", help: "e.g. 'This week only'" },
      { name: "endText", label: "End Date Text", type: "text", default: "", help: "e.g. 'Ends Friday'" },
      { name: "productId", label: "Linked Product ID (optional)", type: "text", default: "" },
      { name: "active", label: "Active (visible on site)", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "info-cards", label: "Info Cards", singular: "Info Card", icon: FileText, category: "Content",
    listColumns: ["type", "title", "accent", "active", "order"],
    fields: [
      { name: "type", label: "Card Type", type: "select", default: "announcement", options: ["sponsor", "product-info", "announcement", "promo", "guide", "warranty", "financing", "collection", "brand"] },
      { name: "title", label: "Title", type: "text", default: "", required: true, full: true },
      { name: "subtitle", label: "Subtitle", type: "text", default: "", full: true },
      { name: "body", label: "Body Text", type: "textarea", default: "", required: true, full: true },
      { name: "accent", label: "Color Theme", type: "select", default: "bronze", options: ["bronze", "ivory", "stone"] },
      { name: "icon", label: "Icon Name", type: "text", default: "shield-check", help: "lucide-react icon name" },
      { name: "imageUrl", label: "Card Image", type: "image", default: "", full: true },
      { name: "link", label: "Link URL (optional)", type: "text", default: "", full: true },
      { name: "buttonText", label: "Button Text", type: "text", default: "", help: "Custom CTA button text" },
      { name: "active", label: "Active", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "sub-brands", label: "Sub-Brands", singular: "Sub-Brand", icon: Boxes, category: "Store",
    listColumns: ["key", "name", "accent", "order"],
    fields: [
      { name: "key", label: "Unique Key (e.g. hey-mobile)", type: "text", default: "", required: true },
      { name: "name", label: "Brand Name", type: "text", default: "", required: true, full: true },
      { name: "tagline", label: "Tagline", type: "text", default: "", full: true },
      { name: "description", label: "Description", type: "textarea", default: "", required: true, full: true },
      { name: "audience", label: "Target Audience", type: "text", default: "", full: true },
      { name: "catalog", label: "Catalog Items (one per line)", type: "textarea", default: "", full: true },
      { name: "accent", label: "Color Theme", type: "select", default: "bronze", options: ["bronze", "ivory", "stone"] },
      { name: "icon", label: "Icon", type: "select", default: "smartphone", options: ["smartphone", "laptop", "crown"] },
      { name: "imageUrl", label: "Brand Image / Logo", type: "image", default: "", full: true },
      { name: "priceRange", label: "Price Range", type: "text", default: "", full: true, help: "e.g. 5,000 - 500,000 ETB" },
      { name: "featured", label: "Featured", type: "boolean", default: false },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "branches", label: "Branches", singular: "Branch", icon: MapPin, category: "Store",
    listColumns: ["name", "kind", "city", "phones", "order"],
    fields: [
      { name: "name", label: "Branch Name", type: "text", default: "", required: true, full: true },
      { name: "kind", label: "Branch Type", type: "select", default: "storefront", options: ["head-office", "storefront", "overflow"] },
      { name: "address", label: "Full Address", type: "text", default: "", required: true, full: true },
      { name: "street", label: "Street", type: "text", default: "" },
      { name: "subCity", label: "Sub-City", type: "text", default: "" },
      { name: "city", label: "City", type: "text", default: "Addis Ababa" },
      { name: "phones", label: "Phone Numbers (comma separated)", type: "text", default: "", required: true, full: true },
      { name: "emails", label: "Emails (comma separated)", type: "text", default: "", full: true },
      { name: "telegram", label: "Telegram Handle", type: "text", default: "" },
      { name: "instagram", label: "Instagram Handle", type: "text", default: "" },
      { name: "facebook", label: "Facebook URL", type: "text", default: "" },
      { name: "website", label: "Website URL", type: "text", default: "" },
      { name: "hours", label: "Opening Hours", type: "text", default: "", full: true },
      { name: "landmark", label: "Nearby Landmark", type: "text", default: "", full: true },
      { name: "services", label: "Services (comma separated)", type: "text", default: "", full: true },
      { name: "managerName", label: "Branch Manager", type: "text", default: "" },
      { name: "parkingInfo", label: "Parking Info", type: "text", default: "", full: true },
      { name: "transportInfo", label: "Transportation Tips", type: "text", default: "", full: true },
      { name: "accentColor", label: "Custom Accent Color", type: "text", default: "", help: "oklch color, e.g. oklch(0.7 0.15 140)" },
      { name: "mapLat", label: "Map Latitude", type: "number", default: null, nullable: true },
      { name: "mapLng", label: "Map Longitude", type: "number", default: null, nullable: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "faqs", label: "FAQs", singular: "FAQ", icon: HelpCircle, category: "Store",
    listColumns: ["question", "category", "active", "order"],
    fields: [
      { name: "question", label: "Question", type: "text", default: "", required: true, full: true },
      { name: "answer", label: "Answer", type: "textarea", default: "", required: true, full: true },
      { name: "category", label: "Category", type: "select", default: "general", options: ["general", "warranty", "visit", "buying", "delivery", "payment"] },
      { name: "helpful", label: "Helpful Votes", type: "number", default: 0, help: "Number of people who found this helpful" },
      { name: "active", label: "Active", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "testimonials", label: "Testimonials", singular: "Testimonial", icon: MessageSquare, category: "Store",
    listColumns: ["name", "role", "rating", "order"],
    fields: [
      { name: "name", label: "Customer Name", type: "text", default: "", required: true },
      { name: "role", label: "Role/Occupation", type: "text", default: "", full: true },
      { name: "quote", label: "Testimonial Quote", type: "textarea", default: "", required: true, full: true },
      { name: "rating", label: "Rating (1-5 stars)", type: "number", default: 5 },
      { name: "avatar", label: "Avatar Image", type: "image", default: "", full: true },
      { name: "location", label: "Customer Location", type: "text", default: "", help: "e.g. Addis Ababa" },
      { name: "productPurchased", label: "Product Purchased", type: "text", default: "", full: true, help: "What did they buy?" },
      { name: "verified", label: "Verified Buyer", type: "boolean", default: true },
      { name: "date", label: "Date Text", type: "text", default: "", help: "e.g. March 2025" },
      { name: "order", label: "Display Order", type: "number", default: 0 },
    ],
  },
  {
    slug: "contact-links", label: "Contact Links", singular: "Contact Link", icon: Phone, category: "Store",
    listColumns: ["label", "detail", "kind", "accent", "active", "order"],
    fields: [
      { name: "label", label: "Label (bold title)", type: "text", default: "", required: true, full: true, help: "e.g. Call the shop, Visit the store, Instagram" },
      { name: "detail", label: "Detail line (shown under the label)", type: "text", default: "", required: true, full: true, help: "e.g. +251 91 973 3358 or @onemobileth" },
      { name: "href", label: "Destination link (click target)", type: "text", default: "", required: true, full: true, help: "tel:+251… · mailto:… · https://… · Google Maps URL" },
      { name: "kind", label: "Type", type: "select", default: "web", options: ["phone", "place", "instagram", "tiktok", "facebook", "youtube", "telegram", "whatsapp", "email", "web"] },
      { name: "accent", label: "Jewel Accent (tile color)", type: "select", default: "gold", options: ["gold", "emerald", "garnet", "rose", "teal", "plum", "sapphire", "amber"] },
      { name: "active", label: "Active (visible in the contact card)", type: "boolean", default: true },
      { name: "order", label: "Display Order", type: "number", default: 0, help: "Lower = appears first. The card font auto-shrinks as you add more entries." },
    ],
  },
  {
    slug: "settings", label: "Site Settings", singular: "Setting", icon: Settings, category: "Appearance",
    listColumns: ["key", "category", "value"],
    fields: [
      { name: "key", label: "Setting Key", type: "text", default: "", required: true, full: true, help: "e.g. brand_name, hero_headline, color_bronze, social_telegram" },
      { name: "category", label: "Category", type: "select", default: "general", options: ["general", "colors", "text", "social", "contact", "section"] },
      { name: "value", label: "Value", type: "textarea", default: "", required: true, full: true },
    ],
  },
  {
    slug: "subscribers", label: "Subscribers", singular: "Subscriber", icon: Mail, category: "Store",
    listColumns: ["email", "name", "active", "source"],
    fields: [
      { name: "email", label: "Email", type: "text", default: "", required: true, full: true },
      { name: "name", label: "Name", type: "text", default: "", full: true },
      { name: "active", label: "Active", type: "boolean", default: true },
      { name: "source", label: "Source", type: "text", default: "footer", help: "e.g. footer, chat, campaign" },
    ],
  },
  {
    slug: "chat-messages", label: "Chat Messages", singular: "Chat Message", icon: MessageCircle, category: "Store",
    listColumns: ["name", "email", "phone", "channel", "handled"],
    fields: [
      { name: "name", label: "Sender Name", type: "text", default: "", full: true },
      { name: "email", label: "Email", type: "text", default: "", full: true },
      { name: "phone", label: "Phone", type: "text", default: "", full: true },
      { name: "message", label: "Message", type: "textarea", default: "", required: true, full: true },
      { name: "channel", label: "Channel", type: "text", default: "chat" },
      { name: "handled", label: "Handled (responded)", type: "boolean", default: false },
    ],
  },
];

// ─── Category groups for sidebar ────────────────────────────────────
const CATEGORIES: { name: string; icon: typeof Package }[] = [
  { name: "Catalog", icon: Package },
  { name: "Content", icon: FileText },
  { name: "Store", icon: MapPin },
  { name: "Appearance", icon: Palette },
];

// ─── Helpers ────────────────────────────────────────────────────────
function emptyFromSchema(def: EntityDef): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const f of def.fields) obj[f.name] = f.default;
  return obj;
}

function coerceForSave(field: FieldDef, raw: unknown): unknown {
  if (field.type === "boolean") return Boolean(raw);
  if (field.type === "number") {
    if (raw === "" || raw === null || raw === undefined) return field.nullable ? null : 0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : field.nullable ? null : 0;
  }
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "string") {
    if (raw === "" && field.nullable) return null;
    return raw;
  }
  return String(raw);
}

function cellValue(row: AnyRecord, key: string): string {
  const v = row[key];
  if (v === null || v === undefined) return "—";
  if (typeof v === "boolean") return v ? "✓" : "—";
  if (typeof v === "number") return String(v);
  const s = String(v);
  return s.length > 50 ? s.slice(0, 47) + "…" : s;
}

function exportJSON(items: AnyRecord[], filename: string) {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Component ──────────────────────────────────────────────────────
export function AdminPanel() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
     
    setIsAdmin(sessionStorage.getItem(SESSION_KEY) === "true");
    const onOpen = () => {
      // The footer "Admin" link ALWAYS asks for the password first —
      // the correct password then leads to the admin console.
      setPw("");
      setPwError(false);
      setPwOpen(true);
    };
    window.addEventListener("hey:open-admin", onOpen as EventListener);
    return () => window.removeEventListener("hey:open-admin", onOpen as EventListener);
  }, []);

  const submitPw = useCallback(() => {
    if (pw === ADMIN_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, "true");
      setIsAdmin(true); setPwOpen(false); setPw(""); setPwError(false); setPanelOpen(true);
      toast.success("Admin mode activated");
    } else { setPwError(true); }
  }, [pw]);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAdmin(false); setPanelOpen(false);
    toast("Admin mode disabled");
  }, []);

  return (
    <>
      <AnimatePresence>
        {pwOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md"
            onClick={() => setPwOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.92, y: 16, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-[90%] max-w-md overflow-hidden rounded-2xl border border-border surface-obsidian grain shadow-2xl"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bronze/60 to-transparent" />
              <button onClick={() => setPwOpen(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              <div className="px-7 py-9">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-bronze/30 bg-bronze/10"><Lock className="h-5 w-5 text-bronze" /></div>
                  <div>
                    <div className="font-mono text-[0.55rem] uppercase tracking-[0.35em] text-bronze">Restricted Access</div>
                    <div className="font-display text-xl text-foreground">Admin Console</div>
                  </div>
                </div>
                <label className="mb-2 block font-mono text-[0.55rem] uppercase tracking-[0.3em] text-muted-foreground">Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} value={pw} autoFocus
                    onChange={(e) => { setPw(e.target.value); setPwError(false); }}
                    onKeyDown={(e) => { if (e.key === "Enter") submitPw(); }}
                    className={`w-full rounded-lg border bg-card/40 px-4 py-3 pr-11 font-mono text-sm text-foreground outline-none ${pwError ? "border-red-500/60" : "border-border focus:border-bronze/50"}`}
                    placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {pwError && <div className="mt-2 font-mono text-[0.65rem] uppercase tracking-widest text-red-400">Incorrect password</div>}
                <button onClick={submitPw} className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-bronze py-3 font-mono text-[0.65rem] uppercase tracking-[0.3em] text-white hover:opacity-90">
                  <ShieldCheck className="h-4 w-4" /> Unlock Console
                </button>
                <p className="mt-4 text-center font-mono text-[0.55rem] uppercase tracking-[0.25em] text-muted-foreground/50">ONE Mobile · Authorized personnel only</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdmin && !panelOpen && (
          <motion.button
            initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.9 }}
            onClick={() => setPanelOpen(true)}
            className="fixed bottom-20 right-4 z-[100] flex items-center gap-2 rounded-full border border-bronze/40 bg-black/90 px-4 py-2 shadow-2xl backdrop-blur-md hover:bg-bronze/10 sm:bottom-6 sm:left-6"
          >
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bronze opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-bronze" /></span>
            <Settings className="h-3.5 w-3.5 text-bronze" />
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-bronze">Admin</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panelOpen && isAdmin && <Dashboard onClose={() => setPanelOpen(false)} onLogout={logout} />}
      </AnimatePresence>
    </>
  );
}

// ─── Dashboard with sidebar ─────────────────────────────────────────
function Dashboard({ onClose, onLogout }: { onClose: () => void; onLogout: () => void }) {
  const [activeSlug, setActiveSlug] = useState<EntitySlug>("products");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const def = useMemo(() => ENTITIES.find((e) => e.slug === activeSlug)!, [activeSlug]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex flex-col bg-background">
      {/* Top bar */}
      <header className="relative flex items-center justify-between gap-4 border-b border-border px-4 py-3 surface-obsidian sm:px-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bronze/50 to-transparent" />
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen((s) => !s)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-foreground lg:hidden">
            <Layers className="h-4 w-4" />
          </button>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-bronze/30 bg-bronze/10"><ShieldCheck className="h-4 w-4 text-bronze" /></div>
          <div className="leading-tight">
            <div className="font-mono text-[0.5rem] uppercase tracking-[0.35em] text-bronze">ONE Console</div>
            <div className="font-display text-base text-foreground sm:text-lg">Backend Admin</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StorageBadge />
          <button onClick={onLogout} className="rounded-md border border-border px-3 py-1.5 font-mono text-[0.55rem] uppercase tracking-[0.25em] text-muted-foreground hover:border-red-500/40 hover:text-red-400">Sign out</button>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-bronze/40 hover:text-bronze"><X className="h-4 w-4" /></button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — desktop (scrollable) */}
        <aside className="hidden w-56 shrink-0 overflow-y-auto scroll-luxe border-r border-border bg-card/20 lg:block">
          <SidebarContent activeSlug={activeSlug} onSelect={setActiveSlug} />
        </aside>

        {/* Sidebar — mobile drawer (scrollable) */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[105] bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
              <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", damping: 26, stiffness: 280 }} className="fixed left-0 top-0 z-[106] flex h-full w-64 flex-col border-r border-border bg-card surface-obsidian lg:hidden">
                <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
                  <span className="font-mono text-[0.55rem] uppercase tracking-[0.3em] text-bronze">Navigation</span>
                  <button onClick={() => setSidebarOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
                </div>
                <div className="flex-1 overflow-y-auto scroll-luxe">
                  <SidebarContent activeSlug={activeSlug} onSelect={(s) => { setActiveSlug(s); setSidebarOpen(false); }} />
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <div className="relative flex-1 overflow-hidden">
          <EntityPanel key={def.slug} def={def} />
        </div>
      </div>
    </motion.div>
  );
}

// ─── Sidebar content ────────────────────────────────────────────────
function SidebarContent({ activeSlug, onSelect }: { activeSlug: EntitySlug; onSelect: (slug: EntitySlug) => void }) {
  return (
    <nav className="flex min-h-full flex-col gap-4 p-3">
      {CATEGORIES.map((cat) => {
        const catEntities = ENTITIES.filter((e) => e.category === cat.name);
        if (catEntities.length === 0) return null;
        const CatIcon = cat.icon;
        return (
          <div key={cat.name}>
            <div className="mb-1.5 flex items-center gap-2 px-2">
              <CatIcon className="h-3 w-3 text-muted-foreground/50" />
              <span className="font-mono text-[0.5rem] uppercase tracking-[0.3em] text-muted-foreground/50">{cat.name}</span>
            </div>
            {catEntities.map((e) => {
              const Icon = e.icon;
              const active = e.slug === activeSlug;
              return (
                <button key={e.slug} onClick={() => onSelect(e.slug)}
                  className={`mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all ${active ? "bg-bronze/15 text-bronze" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{e.label}</span>
                </button>
              );
            })}
          </div>
        );
      })}

      {/* Hidden source-code download — disguised as a tiny version label.
          Long-press (or click) triggers the ZIP download. Looks like a
          decoration but is the owner's emergency "download everything"
          button. */}
      <HiddenSourceDownload />
    </nav>
  );
}

// ─── Hidden source-code download button ─────────────────────────────
// Renders as a tiny "v0.2.3" version number at the bottom of the sidebar.
// A casual visitor would never think to click it. The owner knows it's
// there. On click, triggers a direct browser download of the entire
// source code as a ZIP file.
//
// Uses a direct anchor click (NOT an iframe) — the anchor approach is
// the most reliable for large downloads. The iframe approach caused the
// download to restart repeatedly because the browser kept re-triggering
// the download when the iframe's loading state changed.
function HiddenSourceDownload() {
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);

  function download() {
    if (downloading) return;
    setDownloading(true);
    setDone(false);

    // Show a "preparing" state for 1.5 seconds so the user gets feedback,
    // then trigger the actual download via window.location.href.
    // window.location.href is the MOST RELIABLE way to force a file
    // download — when the server responds with Content-Disposition:
    // attachment, the browser starts the download and stays on the
    // current page. No new tab, no browser display, no re-triggering.
    setTimeout(() => {
      try {
        window.location.href = `/api/export-source?pw=${ADMIN_PASSWORD}`;
        setDone(true);
        setTimeout(() => setDone(false), 5000);
      } catch {
        // Fallback: open in new tab if navigation fails
        window.open(`/api/export-source?pw=${ADMIN_PASSWORD}`, "_blank");
        setDone(true);
        setTimeout(() => setDone(false), 5000);
      } finally {
        setDownloading(false);
      }
    }, 1500);
  }

  return (
    <div className="mt-auto pt-4">
      <button
        onClick={download}
        disabled={downloading}
        title={downloading ? "Preparing download…" : "ONE · v0.3.0"}
        className="group flex w-full items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-muted-foreground/30 transition-all hover:bg-muted hover:text-bronze/60 disabled:opacity-50"
      >
        {downloading ? (
          <Loader2 className="h-2.5 w-2.5 animate-spin" />
        ) : done ? (
          <Check className="h-2.5 w-2.5 text-[oklch(0.7_0.15_150)]" />
        ) : (
          <span className="h-1 w-1 rounded-full bg-current opacity-60" />
        )}
        <span>v0.3.0</span>
      </button>
    </div>
  );
}

// ─── Entity panel (list + form + search + export + drag-reorder) ────
function EntityPanel({ def }: { def: EntityDef }) {
  const [items, setItems] = useState<AnyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // ── Drag-and-drop reorder state ───────────────────────────────────
  // Local order that the user has rearranged. `null` means "use server
  // order". Once the user drags an item, we populate this and show a
  // "Save Order" bar. The order is only persisted when they click Save.
  const [localOrder, setLocalOrder] = useState<AnyRecord[] | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  // ── Scroll position memory ────────────────────────────────────────
  // Persists the list scroll position across edit-form navigations so
  // that when the user clicks Back they land exactly where they were.
  // Keyed per-entity so switching sections doesn't cross-contaminate.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollMemory = useRef<number>(0);
  const SCROLL_KEY_PREFIX = "hey-admin-scroll:";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/${def.slug}`);
      const json = await res.json();
      setItems((json.items ?? []) as AnyRecord[]);
      setLocalOrder(null);
      setOrderDirty(false);
    } catch { toast.error("Failed to load " + def.label.toLowerCase()); setItems([]); }
    finally { setLoading(false); }
  }, [def.slug, def.label]);

  useEffect(() => { setEditing(null); setIsNew(false); setConfirmId(null); setSearch(""); setLocalOrder(null); setOrderDirty(false); load(); }, [def.slug, load]);

  // Save scroll position whenever the list is scrolled.
  const onListScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    scrollMemory.current = e.currentTarget.scrollTop;
  }, []);

  // When returning from the edit form (editing → null), restore scroll.
  // We defer to next paint so the list has re-rendered with full height.
  useEffect(() => {
    if (editing) {
      // Entering edit form — persist current scroll to sessionStorage too
      // so it survives a page reload.
      try {
        sessionStorage.setItem(SCROLL_KEY_PREFIX + def.slug, String(scrollMemory.current));
      } catch { /* ignore */ }
      return;
    }
    // Leaving edit form (or first mount) — restore saved scroll.
    const restore = () => {
      const saved = (() => {
        try { return Number(sessionStorage.getItem(SCROLL_KEY_PREFIX + def.slug) ?? "0"); }
        catch { return 0; }
      })();
      const target = saved || scrollMemory.current;
      if (scrollRef.current && target > 0) {
        scrollRef.current.scrollTop = target;
      }
    };
    // rAF avoids a 0-height container race after list re-render.
    const id = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(id);
  }, [editing, def.slug]);

  // The display list: local order if the user has dragged items, else server order.
  const displayItems = localOrder ?? items;

  const filtered = useMemo(() => {
    if (!search.trim()) return displayItems;
    const q = search.toLowerCase();
    return displayItems.filter((row) => def.listColumns.some((c) => String(row[c] ?? "").toLowerCase().includes(q)));
  }, [displayItems, search, def.listColumns]);

  const startAdd = () => {
    // Remember scroll before opening the form.
    scrollMemory.current = scrollRef.current?.scrollTop ?? 0;
    try { sessionStorage.setItem(SCROLL_KEY_PREFIX + def.slug, String(scrollMemory.current)); } catch { /* ignore */ }
    setEditing(emptyFromSchema(def)); setIsNew(true);
  };
  const startEdit = (row: AnyRecord) => {
    // Remember scroll before opening the form.
    scrollMemory.current = scrollRef.current?.scrollTop ?? 0;
    try { sessionStorage.setItem(SCROLL_KEY_PREFIX + def.slug, String(scrollMemory.current)); } catch { /* ignore */ }
    const base = emptyFromSchema(def);
    const merged: Record<string, unknown> = { ...base };
    for (const f of def.fields) { if (row[f.name] !== undefined) merged[f.name] = row[f.name]; }
    merged.id = row.id;
    setEditing(merged); setIsNew(false);
  };
  const cancelEdit = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    const payload: Record<string, unknown> = {};
    for (const f of def.fields) payload[f.name] = coerceForSave(f, editing[f.name]);
    try {
      if (isNew) {
        const res = await fetch(`/api/admin/${def.slug}?pw=${ADMIN_PASSWORD}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || "Create failed"); }
        toast.success(`${def.singular} created`);
      } else {
        const res = await fetch(`/api/admin/${def.slug}?pw=${ADMIN_PASSWORD}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...payload }) });
        if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || "Update failed"); }
        toast.success(`${def.singular} saved`);
      }
      setEditing(null); setIsNew(false); await load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Save failed"); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/${def.slug}?pw=${ADMIN_PASSWORD}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`${def.singular} deleted`); setConfirmId(null); await load();
    } catch { toast.error("Delete failed"); }
    finally { setSaving(false); }
  };

  // ── Drag-and-drop handlers ────────────────────────────────────────
  // All entities EXCEPT settings can be drag-reordered. Products are
  // also reorderable — their list is sorted by `order ASC, createdAt DESC`
  // on the server (see /api/admin/[entity]/route.ts), so dragging a
  // product assigns it an explicit `order` value that overrides the
  // default newest-first sort.
  const canReorder = def.slug !== "settings";

  // Sensors — PointerSensor covers mouse + pen + most modern touch
  // browsers (which expose touch as pointer events). TouchSensor is
  // added separately with a 200ms delay so the user has to LONG-PRESS
  // before dragging starts; this is critical because a plain tap-drag
  // would conflict with vertical scroll on mobile. The 8px tolerance
  // means small finger jitter during the long-press won't cancel it.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const current = localOrder ?? items;
    const oldIndex = current.findIndex((it) => it.id === active.id);
    const newIndex = current.findIndex((it) => it.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = [...current];
    const [moved] = next.splice(oldIndex, 1);
    next.splice(newIndex, 0, moved);
    setLocalOrder(next);
    setOrderDirty(true);
  };

  // ── Arrow-button reorder (up/down) ───────────────────────────────
  // Lets users move an item one position up or down without dragging.
  // Especially useful on touch devices where drag-to-reorder requires
  // a long-press. Works on the same `localOrder` state as drag, so
  // arrow moves and drag moves can be freely mixed before saving.
  const moveItem = useCallback((id: string, direction: "up" | "down") => {
    const current = localOrder ?? items;
    const idx = current.findIndex((it) => it.id === id);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    const next = [...current];
    // Swap the two items
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setLocalOrder(next);
    setOrderDirty(true);
  }, [localOrder, items]);

  const moveUp = useCallback((id: string) => moveItem(id, "up"), [moveItem]);
  const moveDown = useCallback((id: string) => moveItem(id, "down"), [moveItem]);

  const saveOrder = async () => {
    if (!localOrder) return;
    setSavingOrder(true);
    // Build the reorder payload: assign sequential order values 0..N-1.
    const reorder = localOrder.map((it, idx) => ({ id: it.id, order: idx }));
    try {
      const res = await fetch(`/api/admin/${def.slug}?pw=${ADMIN_PASSWORD}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reorder }),
      });
      if (!res.ok) throw new Error("Reorder failed");
      toast.success(`Order saved — ${reorder.length} items updated`);
      setOrderDirty(false);
      // Keep localOrder as the new source of truth; server now matches.
      await load();
    } catch { toast.error("Failed to save order"); }
    finally { setSavingOrder(false); }
  };

  const resetOrder = () => {
    setLocalOrder(null);
    setOrderDirty(false);
  };

  if (editing) {
    return <EditForm def={def} values={editing} isNew={isNew} saving={saving} onChange={(name, val) => setEditing((prev) => (prev ? { ...prev, [name]: val } : prev))} onCancel={cancelEdit} onSave={save} />;
  }

  return (
    <div ref={scrollRef} onScroll={onListScroll} className="h-full overflow-y-auto scroll-luxe">
      <div className="mx-auto max-w-4xl px-3 py-4 sm:px-6 sm:py-5">
        {/* Header row — mobile friendly */}
        <div className="mb-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-foreground sm:text-2xl">
              {def.label}
              <span className="ml-2 font-mono text-xs text-muted-foreground">{items.length}</span>
            </h2>
            <button onClick={startAdd} disabled={saving}
              className="flex items-center gap-1.5 rounded-full bg-bronze px-4 py-2 text-sm font-semibold text-white active:scale-95 disabled:opacity-50">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          {/* Search + Export row */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/50" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…"
                className="w-full rounded-full border border-border bg-card/40 py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-bronze/50" />
            </div>
            <button onClick={() => exportJSON(filtered, def.slug)} disabled={filtered.length === 0}
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-2.5 text-xs text-muted-foreground hover:border-bronze/40 hover:text-bronze disabled:opacity-30">
              <Download className="h-4 w-4" />
            </button>
          </div>

          {/* Drag-reorder hint / status bar */}
          {canReorder && !search && items.length > 1 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/30 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GripVertical className="h-3.5 w-3.5 text-bronze/60" />
                <span>
                  Drag or use ↑↓ arrows to reorder
                  {orderDirty ? " · unsaved changes" : ""}
                  <span className="ml-1 hidden text-[0.6rem] text-muted-foreground/60 sm:inline">· long-press to drag on touch</span>
                </span>
              </div>
              {orderDirty ? (
                <div className="flex items-center gap-2">
                  <button onClick={resetOrder} disabled={savingOrder}
                    className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40">
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                  <button onClick={saveOrder} disabled={savingOrder}
                    className="flex items-center gap-1.5 rounded-full bg-bronze px-3 py-1.5 text-xs font-semibold text-white active:scale-95 disabled:opacity-50">
                    {savingOrder ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    {savingOrder ? "Saving…" : "Save Order"}
                  </button>
                </div>
              ) : (
                <span className="font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground/50">Auto-saved on server</span>
              )}
            </div>
          )}
        </div>

        {/* List — card-based, drag-and-drop enabled for orderable entities */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-2 border-bronze/20 border-t-bronze" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
            <div className="mb-2 text-sm text-muted-foreground">{search ? "No matches" : "No records yet"}</div>
            {!search && <button onClick={startAdd} className="mt-3 flex items-center gap-1.5 rounded-full bg-bronze px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Add New</button>}
          </div>
        ) : canReorder && !search ? (
          /* Drag-and-drop list */
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={filtered.map((r) => r.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-2">
                {filtered.map((row, idx) => (
                  <SortableRow
                    key={row.id}
                    row={row}
                    def={def}
                    onEdit={startEdit}
                    onDelete={setConfirmId}
                    saving={saving}
                    disabled={saving || savingOrder}
                    onMoveUp={moveUp}
                    onMoveDown={moveDown}
                    isFirst={idx === 0}
                    isLast={idx === filtered.length - 1}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          /* Static list (products / settings / search-filtered) */
          <div className="flex flex-col gap-2">
            {filtered.map((row) => (
              <StaticRow key={row.id} row={row} def={def} onEdit={startEdit} onDelete={setConfirmId} saving={saving} />
            ))}
          </div>
        )}

        {/* Delete confirmation */}
        <AnimatePresence>
          {confirmId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md" onClick={() => setConfirmId(null)}>
              <motion.div initial={{ scale: 0.92, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.92, y: 16, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="w-[90%] max-w-sm rounded-2xl border border-border surface-obsidian p-7 shadow-2xl">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10"><Trash2 className="h-5 w-5 text-red-400" /></div>
                <div className="font-display text-lg text-foreground">Delete this {def.singular.toLowerCase()}?</div>
                <p className="mt-1 text-sm text-muted-foreground/50">This cannot be undone.</p>
                <div className="mt-6 flex gap-2">
                  <button onClick={() => setConfirmId(null)} className="flex-1 rounded-xl border border-border py-3 text-sm text-muted-foreground hover:bg-muted">Cancel</button>
                  <button onClick={() => remove(confirmId)} disabled={saving} className="flex-1 rounded-xl bg-red-500 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">Delete</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Sortable row (drag handle + arrows + content + actions) ───────
function SortableRow({
  row, def, onEdit, onDelete, saving, disabled, onMoveUp, onMoveDown, isFirst, isLast,
}: {
  row: AnyRecord;
  def: EntityDef;
  onEdit: (row: AnyRecord) => void;
  onDelete: (id: string) => void;
  saving: boolean;
  disabled: boolean;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : "auto",
    // NOTE: touch-action is intentionally NOT set here. Setting it on
    // the whole row would block vertical scroll on mobile. It is set
    // only on the drag handle below — that's the only element that
    // needs to capture touch gestures for dragging.
  };

  const imgField = def.fields.find((f) => f.type === "image" || f.name === "image" || f.name === "thumbnail" || f.name === "url" || f.name === "avatar" || f.name === "imageUrl");
  const imgValue = imgField ? String(row[imgField.name] ?? "") : "";
  const title = String(row[def.listColumns[0]] ?? "Untitled");
  const subtitle = def.listColumns.slice(1, 3).map((c) => cellValue(row, c)).filter((v) => v !== "—").join(" · ");

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-xl border border-border bg-card/40 p-3 transition-colors hover:bg-muted/40 active:bg-muted/60 ${isDragging ? "border-bronze/40 shadow-luxe" : ""}`}
    >
      {/* Drag handle — wider on touch devices so it's an easy tap target.
          `touch-none` is critical: it tells the browser to NOT interpret
          touches on this element as scroll/zoom gestures, so TouchSensor
          receives clean touchmove events once the long-press delay
          elapses. The rest of the row remains scrollable normally. */}
      <button
        {...attributes}
        {...listeners}
        disabled={disabled}
        style={{ touchAction: "none" }}
        className="flex h-9 w-8 cursor-grab touch-none items-center justify-center text-muted-foreground/50 hover:text-bronze active:cursor-grabbing active:text-bronze disabled:cursor-not-allowed disabled:opacity-30"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Up/down arrow buttons — alternative to drag for precise
          one-position moves. Especially useful on touch devices where
          drag requires a long-press. Disabled at the first/last position
          respectively, and also disabled while a save is in flight. */}
      <div className="flex shrink-0 flex-col gap-0.5">
        <button
          onClick={() => onMoveUp(row.id)}
          disabled={disabled || isFirst}
          className="flex h-5 w-8 items-center justify-center rounded text-muted-foreground/60 hover:bg-bronze/10 hover:text-bronze active:scale-90 disabled:cursor-not-allowed disabled:opacity-20"
          aria-label="Move up"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onMoveDown(row.id)}
          disabled={disabled || isLast}
          className="flex h-5 w-8 items-center justify-center rounded text-muted-foreground/60 hover:bg-bronze/10 hover:text-bronze active:scale-90 disabled:cursor-not-allowed disabled:opacity-20"
          aria-label="Move down"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Image thumbnail */}
      {imgValue && (
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border">
          <img src={imgValue} alt="" className="h-full w-full object-cover" loading="lazy" />
        </div>
      )}

      {/* Record info */}
      <button onClick={() => onEdit(row)} className="min-w-0 flex-1 text-left">
        <div className="truncate font-display text-sm font-medium text-foreground">{title}</div>
        {subtitle && <div className="truncate text-xs text-muted-foreground">{subtitle}</div>}
        <div className="mt-1 flex flex-wrap gap-1">
          {def.listColumns.map((c) => {
            if (c === "featured" || c === "active" || c === "inStock" || c === "verified") {
              return row[c] ? (
                <span key={c} className="rounded-full bg-bronze/15 px-1.5 py-0.5 text-[0.5rem] font-medium text-bronze">{c}</span>
              ) : null;
            }
            if (c === "price") return <span key={c} className="rounded-full bg-muted/60 px-1.5 py-0.5 text-[0.5rem] text-bronze">{cellValue(row, c)}</span>;
            return null;
          })}
        </div>
      </button>

      {/* Actions */}
      <div className="flex shrink-0 flex-col gap-1.5">
        <button onClick={() => onEdit(row)} disabled={saving} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-bronze active:scale-95 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
        <button onClick={() => onDelete(row.id)} disabled={saving} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-red-400/70 active:scale-95 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

// ─── Static row (no drag — used for products & search-filtered lists) ─
function StaticRow({
  row, def, onEdit, onDelete, saving,
}: {
  row: AnyRecord;
  def: EntityDef;
  onEdit: (row: AnyRecord) => void;
  onDelete: (id: string) => void;
  saving: boolean;
}) {
  const imgField = def.fields.find((f) => f.type === "image" || f.name === "image" || f.name === "thumbnail" || f.name === "url" || f.name === "avatar" || f.name === "imageUrl");
  const imgValue = imgField ? String(row[imgField.name] ?? "") : "";
  const title = String(row[def.listColumns[0]] ?? "Untitled");
  const subtitle = def.listColumns.slice(1, 3).map((c) => cellValue(row, c)).filter((v) => v !== "—").join(" · ");

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card/40 p-3 transition-colors hover:bg-muted/40 active:bg-muted/60">
      {imgValue && (
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border">
          <img src={imgValue} alt="" className="h-full w-full object-cover" loading="lazy" />
        </div>
      )}
      <button onClick={() => onEdit(row)} className="min-w-0 flex-1 text-left">
        <div className="truncate font-display text-sm font-medium text-foreground">{title}</div>
        {subtitle && <div className="truncate text-xs text-muted-foreground">{subtitle}</div>}
        <div className="mt-1 flex flex-wrap gap-1">
          {def.listColumns.map((c) => {
            if (c === "featured" || c === "active" || c === "inStock" || c === "verified") {
              return row[c] ? (
                <span key={c} className="rounded-full bg-bronze/15 px-1.5 py-0.5 text-[0.5rem] font-medium text-bronze">{c}</span>
              ) : null;
            }
            if (c === "price") return <span key={c} className="rounded-full bg-muted/60 px-1.5 py-0.5 text-[0.5rem] text-bronze">{cellValue(row, c)}</span>;
            return null;
          })}
        </div>
      </button>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button onClick={() => onEdit(row)} disabled={saving} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-bronze active:scale-95 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
        <button onClick={() => onDelete(row.id)} disabled={saving} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-red-400/70 active:scale-95 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

// ─── Edit form — mobile friendly with big touch targets ────────────
function EditForm({ def, values, isNew, saving, onChange, onCancel, onSave }: {
  def: EntityDef; values: Record<string, unknown>; isNew: boolean; saving: boolean;
  onChange: (name: string, val: unknown) => void; onCancel: () => void; onSave: () => void;
}) {
  return (
    <div className="h-full overflow-y-auto scroll-luxe">
      <div className="mx-auto max-w-2xl px-3 py-4 sm:px-6 sm:py-5">
        {/* Back button — big touch target */}
        <button onClick={onCancel} className="mb-4 flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground active:scale-95 hover:text-bronze">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Title + Save button */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl text-foreground sm:text-2xl">
            {isNew ? `New ${def.singular}` : `Edit ${def.singular}`}
          </h2>
          <button onClick={onSave} disabled={saving}
            className="flex items-center gap-2 rounded-full bg-bronze px-5 py-2.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-50">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
          </button>
        </div>

        {/* Fields — single column on mobile, bigger inputs */}
        <div className="flex flex-col gap-4">
          {def.fields.map((f) => (
            <div key={f.name}>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                {f.label}
                {f.required && <span className="text-bronze">*</span>}
              </label>

              {f.type === "textarea" ? (
                <textarea
                  value={String(values[f.name] ?? "")}
                  onChange={(e) => onChange(f.name, e.target.value)}
                  rows={4}
                  className="w-full resize-y rounded-xl border border-border bg-card/40 px-4 py-3 text-base text-foreground outline-none focus:border-bronze/50"
                />
              ) : f.type === "boolean" ? (
                <button
                  type="button"
                  onClick={() => onChange(f.name, !values[f.name])}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 active:scale-[0.98] ${
                    values[f.name] ? "border-bronze/40 bg-bronze/10" : "border-border bg-card/40"
                  }`}
                >
                  <span className="text-sm font-medium text-foreground">{values[f.name] ? "✓ Enabled" : "Disabled"}</span>
                  <span className={`relative h-6 w-11 rounded-full transition-colors ${values[f.name] ? "bg-bronze" : "bg-muted-foreground/30"}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-all ${values[f.name] ? "left-5" : "left-0.5"}`} />
                  </span>
                </button>
              ) : f.type === "select" ? (
                <select
                  value={String(values[f.name] ?? "")}
                  onChange={(e) => onChange(f.name, e.target.value)}
                  className="w-full rounded-xl border border-border bg-card/40 px-4 py-3.5 text-base text-foreground outline-none focus:border-bronze/50"
                >
                  {(f.options ?? []).map((opt) => (
                    <option key={opt} value={opt} className="bg-background text-foreground">{opt === "" ? "—" : opt}</option>
                  ))}
                </select>
              ) : f.type === "image" ? (
                <ImageUploadField value={String(values[f.name] ?? "")} onChange={(val) => onChange(f.name, val)} />
              ) : f.type === "color" ? (
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={String(values[f.name] ?? "#000000")}
                    onChange={(e) => onChange(f.name, e.target.value)}
                    className="h-12 w-16 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent"
                  />
                  <input
                    type="text"
                    value={String(values[f.name] ?? "")}
                    onChange={(e) => onChange(f.name, e.target.value)}
                    placeholder="oklch(...) or #hex"
                    className="flex-1 rounded-xl border border-border bg-card/40 px-4 py-3 text-base text-foreground outline-none focus:border-bronze/50"
                  />
                </div>
              ) : (
                <input
                  type={f.type === "number" ? "number" : "text"}
                  value={values[f.name] === null || values[f.name] === undefined ? "" : String(values[f.name])}
                  onChange={(e) => onChange(f.name, f.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
                  className="w-full rounded-xl border border-border bg-card/40 px-4 py-3.5 text-base text-foreground outline-none focus:border-bronze/50"
                />
              )}
              {f.help && <p className="mt-1.5 text-xs text-muted-foreground/50">{f.help}</p>}
            </div>
          ))}
        </div>

        {/* Sticky bottom save bar on mobile */}
        <div className="sticky bottom-0 mt-6 flex gap-2 border-t border-border bg-background/90 p-3 backdrop-blur-md">
          <button onClick={onCancel} disabled={saving} className="flex-1 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground active:scale-95 disabled:opacity-50">Cancel</button>
          <button onClick={onSave} disabled={saving} className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-bronze py-3 text-sm font-semibold text-white active:scale-95 disabled:opacity-50">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Image upload field — mobile friendly with big preview ─────────
function ImageUploadField({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const storage = useUploadStatus();

  const uploadsDisabled = Boolean(storage && storage.storage === "local" && !storage.writable);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/upload?pw=${ADMIN_PASSWORD}`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Upload failed");
      }
      const data = await res.json();
      onChange(data.url);
      toast.success("Image uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Big image preview or upload dropzone */}
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-border">
          <img src={value} alt="" className="h-40 w-full object-cover" />
          <button
            onClick={() => onChange("")}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-red-400 backdrop-blur-sm active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 font-mono text-[0.5rem] text-bronze backdrop-blur-sm">
            ✓ Image set
          </div>
        </div>
      ) : null}

      {/* URL input + Upload button */}
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={uploadsDisabled ? "Paste image URL — file upload is off on this server…" : "Paste image URL…"}
          className="flex-1 rounded-xl border border-border bg-card/40 px-4 py-3 text-sm text-foreground outline-none focus:border-bronze/50"
        />
        <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium active:scale-95 ${
          uploadsDisabled
            ? "border-border bg-card/20 text-muted-foreground/50"
            : "border-bronze/40 bg-bronze/10 text-bronze hover:bg-bronze/20"
        }`}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "Uploading…" : "Upload"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {/* Storage warning — uploads can't be saved on this server */}
      {uploadsDisabled && (
        <p className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-400">
          <CloudOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            File upload is disabled — the server's disk is read-only and Vercel Blob is not
            connected. Paste an image URL instead, or connect a Blob store
            (Vercel → Storage → Create Database → Blob → Redeploy). Hover the
            "Uploads off" badge in the console header for details.
          </span>
        </p>
      )}
    </div>
  );
}
