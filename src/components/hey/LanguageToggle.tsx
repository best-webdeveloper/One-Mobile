"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * LanguageToggle — stable, fast Google Translate dropdown.
 *
 * Reads the ACTUAL language from the `googtrans` cookie (not React state)
 * so it never desyncs. Sets the cookie and reloads ONCE — no auto-changing.
 *
 * Languages: English, Amharic, Somali, Afaan Oromo, Tigrinya.
 */

const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "am", label: "Amharic", native: "አማርኛ" },
  { code: "so", label: "Somali", native: "Soomaali" },
  { code: "om", label: "Afaan Oromo", native: "Afaan Oromoo" },
  { code: "ti", label: "Tigrinya", native: "ትግርኛ" },
];

/** Read the target language from the googtrans cookie.
 *  Cookie format: googtrans=/en/am  (source=en, target=am) */
function getCookieLang(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/googtrans=\/en\/([a-z]+)/i);
  return match?.[1] ?? "en";
}

let scriptLoaded = false;

function loadGoogleTranslate() {
  if (scriptLoaded) return;
  if (typeof window === "undefined") return;
  // @ts-expect-error — Google Translate adds this callback
  window.googleTranslateElementInit = () => {
    // @ts-expect-error
    if (window.google?.translate?.TranslateElement) {
      // @ts-expect-error
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: "en,am,so,om,ti",
          layout: 0,
          autoDisplay: false,
        },
        "google_translate_element"
      );
    }
  };
  const script = document.createElement("script");
  script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.async = true;
  document.head.appendChild(script);
  scriptLoaded = true;
}

export function LanguageToggle() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("en");
  const ref = useRef<HTMLDivElement>(null);

  // On mount: read the ACTUAL language from the cookie (not React state)
  useEffect(() => {
    setCurrent(getCookieLang());
    loadGoogleTranslate();
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const selectLanguage = useCallback((code: string) => {
    setOpen(false);
    if (code === current) return; // no change — don't reload

    // Set the googtrans cookie on multiple domain variants to ensure it sticks
    const hostname = window.location.hostname;
    document.cookie = `googtrans=/en/${code}; path=/`;
    document.cookie = `googtrans=/en/${code}; path=/; domain=${hostname}`;
    // Also set for parent domain (in case of www vs non-www)
    const parts = hostname.split(".");
    if (parts.length > 1) {
      const parent = parts.slice(-2).join(".");
      document.cookie = `googtrans=/en/${code}; path=/; domain=${parent}`;
    }

    // Single reload — Google Translate reads the cookie on page load
    window.location.reload();
  }, [current]);

  const currentLang = LANGUAGES.find((l) => l.code === current) ?? LANGUAGES[0];

  return (
    <div ref={ref} className="relative">
      {/* Hidden Google Translate element container */}
      <div id="google_translate_element" className="hidden" />

      {/* Custom dropdown trigger */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1 rounded-full border border-border bg-card/80 px-2 text-foreground transition-colors hover:bg-muted hover:text-bronze sm:gap-1.5 sm:px-3"
        aria-label="Select language"
        title="Language"
      >
        <Globe className="h-4 w-4 text-bronze" />
        <span className="hidden text-xs font-medium sm:inline">{currentLang.native}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-44 overflow-hidden rounded-2xl border border-border bg-card shadow-luxe backdrop-blur-xl z-50"
          >
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => selectLanguage(lang.code)}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-muted ${
                  current === lang.code ? "bg-bronze/10" : ""
                }`}
              >
                <div className="flex flex-col">
                  <span className={`text-sm ${current === lang.code ? "text-bronze font-medium" : "text-foreground"}`}>
                    {lang.native}
                  </span>
                  <span className="text-[0.6rem] text-muted-foreground">{lang.label}</span>
                </div>
                {current === lang.code && (
                  <Check className="h-4 w-4 text-bronze" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
