"use client";

import { useState, useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * ThemeToggle — switches the entire site between dark and light mode.
 *
 * - Toggles the `light` class on <html>.
 * - Persists the choice in localStorage.
 * - Defaults to dark mode (the site's native look).
 * - The toggle button sits in the Nav bar (next to search/hamburger).
 * - All colors swap via CSS variables — no component changes needed.
 */
const THEME_KEY = "hey-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  // Always start in dark mode — no localStorage persistence.
  // The user can toggle to light mode during their session, but
  // refreshing the page always returns to dark mode.
  useEffect(() => {
    setTheme("dark");
    document.documentElement.classList.remove("light");
    setMounted(true);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    // Per-session only — do NOT persist to localStorage
    if (next === "light") {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
  }

  // Don't render the icon until mounted to avoid hydration mismatch
  // (the server doesn't know the user's theme preference).
  if (!mounted) {
    return (
      <button
        className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground sm:h-10 sm:w-10"
        aria-label="Toggle theme"
      >
        <Moon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted sm:h-10 sm:w-10"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === "dark" ? (
          <motion.span
            key="moon"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Moon className="h-5 w-5" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: -90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Sun className="h-5 w-5 text-bronze" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
