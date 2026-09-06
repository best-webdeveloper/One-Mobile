"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Lock,
  Save,
  Loader2,
  Check,
  Eye,
  EyeOff,
  Upload,
  Link as LinkIcon,
  ImageIcon,
  CheckCircle2,
  Plus,
  AlertTriangle,
  Phone,
  Send,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { formatETB } from "@/lib/brand";

/* Reuses the admin password. Site owner enters this the first time per session
   to unlock the inline editor — same key used by the AdminPanel. */
const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";
const SESSION_KEY = "hey-inline-edit";

function isUnlocked() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

function setUnlocked(v: boolean) {
  try {
    if (v) sessionStorage.setItem(SESSION_KEY, "true");
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * InlineProductEditor — TRUE in-place editing.
 *
 * When `open` is true:
 *   1. If not authed → password screen.
 *   2. Once authed → the ProductQuickView's content becomes editable
 *      in-place. The user clicks any text on the product card and edits
 *      it right there (contentEditable). Visual cues (dashed bronze
 *      outlines) mark every editable field.
 *   3. The user can:
 *        - click any text → edit it in place
 *        - click the price → edit it in place
 *        - toggle Sold Out / Available inline
 *        - upload an image (file picker) or paste a URL
 *        - click "Save changes" → PUT /api/admin/products → live update
 *
 * The editor itself is rendered as a transparent overlay that lets the
 * underlying ProductQuickView show through; we layer editing affordances
 * on top. Because the ProductQuickView is the source of truth for layout,
 * we mirror its structure here and use contentEditable on the same DOM
 * nodes the user already sees.
 *
 * Implementation: we render a compact control bar at the bottom + a few
 * floating affordances (image upload, sold toggle) over the live card.
 * The actual text fields are made editable by setting contentEditable on
 * specific data-edit targets that we render into the ProductQuickView
 * itself. To keep things decoupled, this editor component ALSO renders
 * its own copy of the card layout (so it works even if the parent hasn't
 * been updated), but it looks identical to the live view.
 */
export function InlineProductEditor({
  product,
  open,
  onClose,
  onSaved,
}: {
  product: Product | null;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}) {
  const [authed, setAuthed] = useState(isUnlocked());
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // ── Live form state — kept in plain strings so we can bind them to
  //    contentEditable elements without re-rendering on every keystroke.
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [inStock, setInStock] = useState(true);
  const [brand, setBrand] = useState("");
  const [subBrand, setSubBrand] = useState("");
  const [image, setImage] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Per-product contact overrides — phone + telegram. These let the owner
  // change the "Call to Buy" number and the Telegram handle directly from
  // the inline editor on a specific product, without going to the backend.
  const [phone, setPhone] = useState("");
  const [telegram, setTelegram] = useState("");

  // Image upload state
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync form state when product changes / panel opens
  useEffect(() => {
    if (product && open) {
      setName(product.name ?? "");
      setDescription(product.description ?? "");
      setFeatures(product.features ?? "");
      setPrice(String(product.price ?? ""));
      setOldPrice(product.oldPrice ? String(product.oldPrice) : "");
      setInStock(!!product.inStock);
      setBrand(product.brand ?? "");
      setSubBrand(product.subBrand ?? "");
      setImage(product.image ?? null);
      setPhone(product.phone ?? "");
      setTelegram(product.telegram ?? "");
      setSaved(false);
      setErr(null);
      setUploadErr(null);
      setImageUrlInput("");
    }
  }, [product, open]);

  // Reset password screen when closing
  useEffect(() => {
    if (!open) {
      setPw("");
      setPwError(false);
      setShowImagePicker(false);
    }
  }, [open]);

  // Escape closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function tryAuth() {
    if (pw === ADMIN_PASSWORD) {
      setUnlocked(true);
      setAuthed(true);
      setPw("");
      setPwError(false);
    } else {
      setPwError(true);
    }
  }

  // ── Image upload: POST multipart to /api/upload, get back a URL ──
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
      setImage(url);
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
    setImage(u);
    setShowImagePicker(false);
    setImageUrlInput("");
  }

  async function save() {
    if (!product) return;
    setSaving(true);
    setErr(null);
    setSaved(false);

    const priceNum = Number(price);
    const oldPriceNum = oldPrice ? Number(oldPrice) : null;
    if (Number.isNaN(priceNum)) {
      setErr("Price must be a number");
      setSaving(false);
      return;
    }

    const body = {
      id: product.id,
      name,
      description: description || null,
      features: features || null,
      price: priceNum,
      oldPrice: oldPriceNum,
      inStock,
      brand: brand || null,
      subBrand: subBrand || null,
      image: image || null,
      // Per-product contact overrides — empty string becomes null so the
      // quick view falls back to the site-wide defaults.
      phone: phone.trim() || null,
      telegram: telegram.trim() || null,
    };

    try {
      const res = await fetch(`/api/admin/products?pw=${ADMIN_PASSWORD}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      const updated = (await res.json()) as Product;
      setSaved(true);
      setTimeout(() => {
        onSaved({ ...product, ...updated });
        onClose();
      }, 800);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  // The contentEditable handler: store text on input. We use plain DOM
  //innerText so line breaks are preserved for the description / features.
  function editableProps(
    value: string,
    onChange: (v: string) => void,
    opts: { multiline?: boolean; placeholder?: string } = {}
  ) {
    return {
      contentEditable: true,
      suppressContentEditableWarning: true,
      spellCheck: false,
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        const text = opts.multiline
          ? e.currentTarget.innerText.replace(/\u00a0/g, " ")
          : e.currentTarget.textContent ?? "";
        onChange(text.trim());
      },
      // Allow Enter to create newlines in multiline fields; otherwise
      // prevent default so single-line fields stay single-line.
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (!opts.multiline && e.key === "Enter") {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      },
      "data-placeholder": opts.placeholder,
      className:
        "hey-editable outline-none focus:bg-bronze/[0.06] focus:ring-2 focus:ring-bronze/30 rounded-md transition-colors cursor-text",
      // Initial content — we set this via dangerouslySetInnerHTML once on
      // mount so React doesn't fight with contentEditable on re-renders.
      // (We only re-set when the product actually changes via the `key`
      // prop on the wrapping container.)
      dangerouslySetInnerHTML: { __html: escapeHtml(value) },
    };
  }

  return (
    <AnimatePresence>
      {open && product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-stretch justify-center sm:items-center sm:p-6"
        >
          <div
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Sheet — same shape as ProductQuickView so the user edits in
              the same place they were just looking at. */}
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.6 }}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className="relative z-10 flex h-[100svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-bronze/40 surface-obsidian grain shadow-luxe sm:h-auto sm:max-h-[92vh] sm:rounded-3xl"
          >
            {/* Header — editing banner */}
            <div className="flex shrink-0 items-center justify-between border-b border-bronze/30 bg-bronze/[0.06] px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bronze opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-bronze" />
                </span>
                <div>
                  <h3 className="font-display text-sm text-foreground">
                    Editing in place
                  </h3>
                  <p className="font-mono text-[0.5rem] uppercase tracking-widest text-bronze/70">
                    Click any text below to edit it · changes save to the live site
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted"
                aria-label="Close editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!authed ? (
              /* === PASSWORD SCREEN === */
              <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-bronze/40 bg-bronze/10 text-bronze">
                  <Lock className="h-7 w-7" />
                </div>
                <div className="text-center">
                  <p className="font-display text-lg text-foreground">
                    Editor access
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enter the editor password to make changes to this product.
                  </p>
                </div>
                <div className="w-full max-w-xs">
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      value={pw}
                      autoFocus
                      onChange={(e) => {
                        setPw(e.target.value);
                        setPwError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") tryAuth();
                      }}
                      placeholder="Password"
                      className={`w-full rounded-full border bg-card/40 py-3 pl-5 pr-12 text-center text-foreground placeholder:text-muted-foreground focus:outline-none ${
                        pwError
                          ? "border-[oklch(0.62_0.22_25)] focus:ring-2 focus:ring-[oklch(0.62_0.22_25)]/30"
                          : "border-border focus:border-bronze/60 focus:ring-2 focus:ring-bronze/20"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {pwError && (
                    <p className="mt-2 text-center text-xs text-[oklch(0.7_0.2_25)]">
                      Wrong password. Try again.
                    </p>
                  )}
                  <button
                    onClick={tryAuth}
                    disabled={!pw}
                    className="mt-4 w-full rounded-full bg-bronze px-5 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-40"
                  >
                    Unlock
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* === EDITABLE CARD — mirrors the ProductQuickView layout === */}
                {/* `key` resets contentEditable on product change so initial
                    innerHTML is always correct. */}
                <div
                  key={product.id}
                  className="flex-1 overflow-y-auto scroll-luxe"
                >
                  {/* Hero image — click to change */}
                  <div
                    className="group/img relative aspect-[4/3] w-full cursor-pointer overflow-hidden sm:aspect-[16/10]"
                    onClick={() => setShowImagePicker((s) => !s)}
                  >
                    {image ? (
                      <img
                        src={image}
                        alt={name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
                        <ImageIcon className="h-10 w-10 opacity-40" />
                        <span className="text-xs">Click to add image</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                    {/* Hover overlay */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/img:opacity-100">
                      <div className="flex items-center gap-2 rounded-full bg-bronze px-4 py-2 text-sm font-semibold text-white">
                        <Upload className="h-4 w-4" />
                        Change image
                      </div>
                    </div>
                    {/* SOLD stamp toggle */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInStock((s) => !s);
                      }}
                      className={`absolute right-4 top-4 z-10 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md transition-colors ${
                        !inStock
                          ? "border-[oklch(0.62_0.22_25)] bg-[oklch(0.62_0.22_25)]/20 text-[oklch(0.85_0.22_25)]"
                          : "border-[oklch(0.7_0.15_150)]/40 bg-[oklch(0.7_0.15_150)]/10 text-[oklch(0.85_0.15_150)]"
                      }`}
                    >
                      {!inStock ? (
                        <>
                          <AlertTriangle className="h-3 w-3" />
                          SOLD OUT
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          AVAILABLE
                        </>
                      )}
                    </button>
                  </div>

                  {/* Image picker popover */}
                  <AnimatePresence>
                    {showImagePicker && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden border-b border-border bg-card/40"
                      >
                        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-bronze px-4 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.01] disabled:opacity-60"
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
                                className="w-full rounded-full border border-border bg-card/40 py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-bronze/50 focus:outline-none"
                              />
                            </div>
                            <button
                              onClick={applyImageUrl}
                              disabled={!imageUrlInput.trim()}
                              className="rounded-full border border-bronze/40 bg-bronze/10 px-4 py-3 text-sm font-medium text-bronze transition-colors hover:bg-bronze/20 disabled:opacity-40"
                            >
                              Use
                            </button>
                          </div>
                        </div>
                        {uploadErr && (
                          <p className="px-4 pb-3 text-xs text-[oklch(0.7_0.2_25)]">
                            {uploadErr}
                          </p>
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

                  {/* === BODY === All text fields are contentEditable in place. */}
                  <div className="px-5 pb-32 pt-6 sm:px-8">
                    {/* Brand + sub-brand row */}
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span
                        {...editableProps(brand, setBrand, {
                          placeholder: "Brand",
                        })}
                        className="rounded-full border border-border bg-card/80 px-2.5 py-1 font-mono text-[0.5rem] uppercase tracking-widest text-foreground/80"
                      />
                      <span
                        {...editableProps(subBrand, setSubBrand, {
                          placeholder: "Sub-brand",
                        })}
                        className="rounded-full border border-bronze/30 bg-card/80 px-2.5 py-1 font-mono text-[0.55rem] uppercase tracking-widest text-bronze"
                      />
                    </div>

                    {/* Title */}
                    <h2
                      {...editableProps(name, setName, {
                        placeholder: "Product name",
                      })}
                      className="font-display text-2xl font-medium leading-tight text-foreground sm:text-4xl"
                    />

                    {/* Price block */}
                    <div className="mb-5 mt-4 flex flex-wrap items-baseline gap-3 rounded-2xl border border-bronze/20 bg-bronze/[0.04] px-4 py-3">
                      <span className="font-mono text-[0.55rem] uppercase tracking-widest text-bronze/70">
                        Price:
                      </span>
                      <span
                        {...editableProps(price, setPrice, {
                          placeholder: "0",
                        })}
                        className="font-display text-3xl font-semibold text-bronze sm:text-4xl"
                      />
                      <span className="text-sm text-muted-foreground">ETB</span>
                      <span className="mx-2 text-[0.6rem] text-muted-foreground">
                        Old:
                      </span>
                      <span
                        {...editableProps(oldPrice, setOldPrice, {
                          placeholder: "—",
                        })}
                        className="text-sm text-muted-foreground line-through"
                      />
                      {/* Prominent Sold / Available toggle button */}
                      <button
                        type="button"
                        onClick={() => setInStock((s) => !s)}
                        className={`ml-auto flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-widest transition-all hover:scale-[1.02] ${
                          !inStock
                            ? "border-[oklch(0.62_0.22_25)] bg-[oklch(0.62_0.22_25)] text-white shadow-[0_0_20px_-5px_oklch(0.62_0.22_25)]"
                            : "border-[oklch(0.7_0.15_150)]/40 bg-[oklch(0.7_0.15_150)]/15 text-[oklch(0.85_0.15_150)] hover:bg-[oklch(0.7_0.15_150)]/25"
                        }`}
                        aria-pressed={!inStock}
                      >
                        {!inStock ? (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Sold Out
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Available
                          </>
                        )}
                      </button>
                    </div>

                    {/* Description */}
                    <div className="mb-6">
                      <h3 className="mb-2 font-mono text-[0.6rem] uppercase tracking-widest text-bronze">
                        Description
                      </h3>
                      <div
                        {...editableProps(description, setDescription, {
                          multiline: true,
                          placeholder: "Tap here to add a description…",
                        })}
                        className="min-h-[80px] whitespace-pre-line text-pretty text-sm leading-relaxed text-foreground/85 sm:text-base"
                      />
                    </div>

                    {/* Features */}
                    <div className="mb-6">
                      <h3 className="mb-2 font-mono text-[0.6rem] uppercase tracking-widest text-bronze">
                        Highlights (one per line)
                      </h3>
                      <div
                        {...editableProps(features, setFeatures, {
                          multiline: true,
                          placeholder: "Tap here to add highlights…",
                        })}
                        className="min-h-[60px] whitespace-pre-line text-sm leading-relaxed text-foreground/85"
                      />
                    </div>

                    {/* Contact overrides — per-product phone + telegram.
                        These power the "Call to Buy" button and the
                        Telegram action on this product's quick-view. When
                        left empty, the quick view falls back to the
                        site-wide defaults. */}
                    <div className="mb-6 rounded-2xl border border-bronze/20 bg-bronze/[0.04] p-4">
                      <h3 className="mb-3 font-mono text-[0.6rem] uppercase tracking-widest text-bronze">
                        Contact for this product
                      </h3>
                      <div className="flex flex-col gap-4">
                        {/* Phone */}
                        <div className="flex flex-col gap-1.5">
                          <label className="flex items-center gap-1.5 font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground">
                            <Phone className="h-3 w-3 text-bronze/70" />
                            Main phone (Call to Buy)
                          </label>
                          <div
                            {...editableProps(phone, setPhone, {
                              placeholder: "e.g. +251 91 973 3358 — leave empty for site default",
                            })}
                            className="rounded-lg border border-border bg-card/60 px-3 py-2.5 text-base text-foreground"
                          />
                        </div>
                        {/* Telegram */}
                        <div className="flex flex-col gap-1.5">
                          <label className="flex items-center gap-1.5 font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground">
                            <Send className="h-3 w-3 text-bronze/70" />
                            Telegram username / link
                          </label>
                          <div
                            {...editableProps(telegram, setTelegram, {
                              placeholder: "e.g. https://instagram.com/onemobileth — leave empty for site default",
                            })}
                            className="rounded-lg border border-border bg-card/60 px-3 py-2.5 text-base text-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    {err && (
                      <div className="mb-4 rounded-xl border border-[oklch(0.62_0.22_25)]/40 bg-[oklch(0.62_0.22_25)]/10 p-3 text-sm text-[oklch(0.8_0.2_25)]">
                        {err}
                      </div>
                    )}
                  </div>
                </div>

                {/* === STICKY SAVE BAR === */}
                <div className="shrink-0 border-t border-bronze/30 bg-background/90 px-4 py-3 backdrop-blur-xl sm:px-6">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={save}
                      disabled={saving || saved}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-bronze px-4 py-3 text-sm font-semibold text-white shadow-bronze transition-transform hover:scale-[1.01] disabled:opacity-60"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving…
                        </>
                      ) : saved ? (
                        <>
                          <Check className="h-4 w-4" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Save changes
                        </>
                      )}
                    </button>
                    <button
                      onClick={onClose}
                      className="rounded-full border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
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
