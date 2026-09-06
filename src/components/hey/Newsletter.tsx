"use client";

import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Check, Loader2, ArrowRight } from "lucide-react";

const STORAGE_KEY = "hey-subscribers";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getStoredEmails(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function storeEmail(email: string): void {
  const emails = getStoredEmails();
  if (!emails.includes(email)) {
    emails.push(email);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
  }
}

/** Premium newsletter subscription form with validation + success state. */
export function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }
    setStatus("loading");
    setMessage("");

    const normalized = email.trim().toLowerCase();
    const existing = getStoredEmails();
    storeEmail(normalized);

    // Persist to the Subscriber table (server). Falls back to the
    // localStorage record above when offline / server unreachable.
    let serverOk = false;
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });
      serverOk = res.ok;
    } catch {
      serverOk = false;
    }

    if (existing.includes(normalized)) {
      setStatus("success");
      setMessage("You're already on the list. We'll be in touch.");
    } else {
      setStatus("success");
      setMessage(
        serverOk
          ? "Welcome to the ONE circle. Check your inbox soon."
          : "You're on the list. We'll be in touch."
      );
    }
    setEmail("");
  };

  return (
    <div className="card-luxe relative overflow-hidden rounded-2xl p-5">
      {/* slow specular sweep across the gold plate */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-sheen-sweep bg-gradient-to-r from-transparent via-[oklch(0.95_0.04_90/0.13)] to-transparent motion-reduce:animate-none"
      />
      <div className="relative">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/30 bg-gold/10 text-gold drop-shadow-[0_0_8px_oklch(0.84_0.14_76/0.35)]">
            <Mail className="h-4 w-4" />
          </div>
          <div>
            <h4 className="font-display text-sm font-medium text-foreground">
              Exclusive Deals
            </h4>
            <p className="eyebrow-luxe mt-0.5">
              Price drops · Launches · Trade-in bonuses
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {status === "success" ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2.5 rounded-xl border border-[oklch(0.7_0.15_150)]/30 bg-[oklch(0.7_0.15_150)]/10 px-3 py-2.5"
            >
              <Check className="h-4 w-4 shrink-0 text-[oklch(0.7_0.15_150)]" />
              <p className="text-xs text-foreground/90">{message}</p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={onSubmit}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "error") setStatus("idle");
                }}
                placeholder="your@email.com"
                disabled={status === "loading"}
                className="flex-1 rounded-full border border-gold/25 bg-card/50 px-4 py-2.5 text-sm text-foreground transition-colors duration-300 placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/25 disabled:opacity-50"
                aria-label="Email address"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="btn-gold group flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:transform-none"
              >
                <span className="relative z-10 flex items-center gap-1.5">
                  {status === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Subscribe
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </span>
                <span
                  aria-hidden
                  className="absolute inset-0 animate-shimmer motion-reduce:animate-none"
                />
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {status === "error" && message && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 text-xs text-[oklch(0.7_0.2_25)]"
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>

        <p className="mt-2.5 text-[0.6rem] leading-relaxed text-muted-foreground/70">
          Weekly price drops · new arrivals · trade-in bonuses. No spam —
          unsubscribe anytime.
        </p>
      </div>
    </div>
  );
}
