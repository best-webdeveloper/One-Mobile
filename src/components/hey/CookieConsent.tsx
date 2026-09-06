"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, X } from "lucide-react";

const STORAGE_KEY = "hey-cookie-consent";

/** Minimal cookie consent — tiny pill, not a massive banner. */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEY);
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 6000);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accepted: true, date: new Date().toISOString() }));
    setVisible(false);
  };

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accepted: false, date: new Date().toISOString() }));
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
          /* Bottom-right corner: never covers center content or headlines.
             Sits just above the fixed BottomNav (bottom-[4.75rem] on small
             screens), tucks closer to the edge on larger viewports. */
          className="fixed bottom-[4.75rem] right-3 z-[75] flex items-center gap-2 rounded-full border border-[var(--gold-hairline)] bg-card/95 py-1.5 pl-3 pr-1.5 shadow-luxe backdrop-blur-md sm:bottom-6 sm:right-6"
          role="region"
          aria-label="Cookie consent"
        >
          <Cookie className="h-3.5 w-3.5 shrink-0 text-gold" />
          <span className="whitespace-nowrap text-[0.65rem] text-foreground/80">
            We use cookies
          </span>
          <button
            onClick={accept}
            className="btn-gold rounded-full px-2.5 py-1 text-[0.6rem] font-semibold"
          >
            OK
          </button>
          <button
            onClick={dismiss}
            className="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="h-3 w-3" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
