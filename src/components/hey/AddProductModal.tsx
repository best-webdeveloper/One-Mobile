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
  KeyRound,
  DollarSign,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { formatETB } from "@/lib/brand";

/* Reuses the admin password. Asks every time — no session persistence. */
const ADD_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "onemobile2026";

/**
 * AddProductModal — opens when the hidden "+" button in the Products
 * section is clicked.
 *
 * Flow:
 *   1. Password screen (asked every time).
 *   2. Once authed, show a form: name, brand, sub-brand, category, price,
 *      old price, description, features, in-stock toggle, and image
 *      upload (from device OR paste URL).
 *   3. Save → POST /api/admin/products → on success, calls onAdded(product)
 *      so the parent can prepend the new product to its list.
 */
export function AddProductModal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (product: Product) => void;
}) {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [subBrand, setSubBrand] = useState("");
  const [category, setCategory] = useState("mobile");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [inStock, setInStock] = useState(true);
  const [image, setImage] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Image upload state
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset everything when the modal closes
  useEffect(() => {
    if (!open) {
      setAuthed(false);
      setPw("");
      setPwError(false);
      setShowPw(false);
      setName("");
      setBrand("");
      setSubBrand("");
      setCategory("mobile");
      setPrice("");
      setOldPrice("");
      setDescription("");
      setFeatures("");
      setInStock(true);
      setImage(null);
      setSaved(false);
      setErr(null);
      setUploadErr(null);
      setShowImagePicker(false);
      setImageUrlInput("");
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
    if (pw === ADD_PASSWORD) {
      setAuthed(true);
      setPw("");
      setPwError(false);
    } else {
      setPwError(true);
    }
  }

  // Image upload
  async function handleFileUpload(file: File) {
    setUploading(true);
    setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/upload?pw=${ADD_PASSWORD}`, {
        method: "POST",
        body: fd,
      });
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
    setSaving(true);
    setErr(null);
    setSaved(false);

    const priceNum = Number(price);
    if (Number.isNaN(priceNum)) {
      setErr("Price must be a number");
      setSaving(false);
      return;
    }
    if (!name.trim()) {
      setErr("Product name is required");
      setSaving(false);
      return;
    }

    const body = {
      name: name.trim(),
      brand: brand.trim() || null,
      subBrand: subBrand.trim() || null,
      category,
      price: priceNum,
      oldPrice: oldPrice ? Number(oldPrice) : null,
      currency: "ETB",
      description: description.trim() || null,
      features: features.trim() || null,
      image: image || null,
      inStock,
      featured: false,
    };

    try {
      const res = await fetch(`/api/admin/products?pw=${ADD_PASSWORD}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      const created = (await res.json()) as Product;
      setSaved(true);
      setTimeout(() => {
        onAdded(created);
        onClose();
      }, 800);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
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
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.6 }}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className="relative z-10 flex h-[100svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-bronze/40 surface-obsidian grain shadow-luxe sm:h-auto sm:max-h-[92vh] sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-bronze/30 bg-bronze/[0.06] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bronze opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-bronze" />
                </span>
                <div>
                  <h3 className="font-display text-sm text-foreground">
                    {authed ? "Add new product" : "Add product — locked"}
                  </h3>
                  <p className="font-mono text-[0.5rem] uppercase tracking-widest text-bronze/70">
                    {authed
                      ? "Fill the details · image upload supported"
                      : "Enter password to add a product"}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!authed ? (
              /* === PASSWORD SCREEN === */
              <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-bronze/40 bg-bronze/10 text-bronze">
                  <KeyRound className="h-7 w-7" />
                </div>
                <div className="text-center">
                  <p className="font-display text-lg text-foreground">Add product access</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enter the password to add a new product. You'll be asked every time.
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
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwError && (
                    <p className="mt-2 text-center text-xs text-[oklch(0.7_0.2_25)]">
                      Wrong password.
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
                {/* === ADD PRODUCT FORM === */}
                <div className="flex-1 overflow-y-auto scroll-luxe p-5">
                  {/* Image upload area */}
                  <div
                    className="group/img relative mb-4 aspect-[4/3] cursor-pointer overflow-hidden rounded-2xl border border-border"
                    onClick={() => setShowImagePicker((s) => !s)}
                  >
                    {image ? (
                      <img src={image} alt="Product preview" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-card/40 text-muted-foreground">
                        <ImageIcon className="h-10 w-10 opacity-40" />
                        <span className="text-xs">Click to add product image</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/img:opacity-100">
                      <div className="flex items-center gap-2 rounded-full bg-bronze px-4 py-2 text-sm font-semibold text-white">
                        <Upload className="h-4 w-4" />
                        {image ? "Change image" : "Upload image"}
                      </div>
                    </div>
                  </div>

                  {/* Image picker popover */}
                  <AnimatePresence>
                    {showImagePicker && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4 overflow-hidden rounded-2xl border border-border bg-card/40"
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
                          <p className="px-4 pb-3 text-xs text-[oklch(0.7_0.2_25)]">{uploadErr}</p>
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

                  {/* Name */}
                  <Field label="Product name *">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputCls}
                      placeholder="e.g. iPhone 17 Pro Max"
                    />
                  </Field>

                  {/* Brand + Sub-brand */}
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Brand">
                      <input
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className={inputCls}
                        placeholder="Apple"
                      />
                    </Field>
                    <Field label="Sub-brand">
                      <input
                        value={subBrand}
                        onChange={(e) => setSubBrand(e.target.value)}
                        className={inputCls}
                        placeholder="Apple at ONE"
                      />
                    </Field>
                  </div>

                  {/* Category + In-stock */}
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Category">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={inputCls}
                      >
                        <option value="mobile" className="bg-card">Mobile</option>
                        <option value="computer" className="bg-card">Computer</option>
                        <option value="creator" className="bg-card">Creator</option>
                        <option value="premium" className="bg-card">Premium</option>
                        <option value="accessory" className="bg-card">Accessory</option>
                        <option value="gaming" className="bg-card">Gaming</option>
                      </select>
                    </Field>
                    <Field label="Availability">
                      <button
                        type="button"
                        onClick={() => setInStock((s) => !s)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                          inStock
                            ? "border-[oklch(0.7_0.15_150)]/40 bg-[oklch(0.7_0.15_150)]/15 text-[oklch(0.85_0.15_150)]"
                            : "border-[oklch(0.62_0.22_25)]/40 bg-[oklch(0.62_0.22_25)]/15 text-[oklch(0.85_0.22_25)]"
                        }`}
                      >
                        {inStock ? "Available" : "Sold Out"}
                      </button>
                    </Field>
                  </div>

                  {/* Price + Old price */}
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Price (ETB) *" icon={DollarSign}>
                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className={inputCls}
                        placeholder="269000"
                      />
                    </Field>
                    <Field label="Old price (optional)">
                      <input
                        type="number"
                        value={oldPrice}
                        onChange={(e) => setOldPrice(e.target.value)}
                        className={inputCls}
                        placeholder="—"
                      />
                    </Field>
                  </div>

                  {/* Live price preview */}
                  {price && !Number.isNaN(Number(price)) && (
                    <div className="mb-4 rounded-xl border border-bronze/20 bg-bronze/[0.04] px-4 py-2.5">
                      <span className="font-mono text-[0.5rem] uppercase tracking-widest text-bronze/70">
                        Preview:
                      </span>
                      <span className="ml-2 font-display text-lg font-semibold text-bronze">
                        {formatETB(Number(price))}
                      </span>
                      {oldPrice && !Number.isNaN(Number(oldPrice)) && (
                        <span className="ml-2 text-sm text-muted-foreground line-through">
                          {formatETB(Number(oldPrice))}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  <Field label="Description">
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      className={`${inputCls} resize-y`}
                      placeholder="Full product description…"
                    />
                  </Field>

                  {/* Features */}
                  <Field label="Features (one per line)">
                    <textarea
                      value={features}
                      onChange={(e) => setFeatures(e.target.value)}
                      rows={3}
                      className={`${inputCls} resize-y font-mono text-xs`}
                      placeholder={"256GB storage\n5G dual SIM\n1 year warranty"}
                    />
                  </Field>

                  {err && (
                    <div className="mb-4 rounded-xl border border-[oklch(0.62_0.22_25)]/40 bg-[oklch(0.62_0.22_25)]/10 p-3 text-sm text-[oklch(0.8_0.2_25)]">
                      {err}
                    </div>
                  )}
                </div>

                {/* Save bar */}
                <div className="shrink-0 border-t border-bronze/30 bg-background/90 px-4 py-3 backdrop-blur-xl sm:px-6">
                  <button
                    onClick={save}
                    disabled={saving || saved || !name.trim() || !price.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-bronze px-4 py-3 text-sm font-semibold text-white shadow-bronze transition-transform hover:scale-[1.01] disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Adding…
                      </>
                    ) : saved ? (
                      <>
                        <Check className="h-4 w-4" />
                        Added
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Add product
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const inputCls =
  "w-full rounded-xl border border-border bg-card/40 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-bronze/50 focus:outline-none focus:ring-2 focus:ring-bronze/15";

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: typeof DollarSign;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[0.55rem] uppercase tracking-widest text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </label>
      {children}
    </div>
  );
}
