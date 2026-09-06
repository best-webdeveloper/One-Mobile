"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

/**
 * Scroll-reveal cinematic headline: "The best Electronics Store in Ethiopia".
 * Background behind the writing is a soft organic blob, not a rectangle.
 */
export function ScrollHeadline() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["10%", "-10%"]);
  const scale = useTransform(scrollYProgress, [0, 0.3, 1], [0.92, 1, 1.02]);
  const blur = useTransform(
    scrollYProgress,
    [0, 0.1, 0.7, 1],
    ["blur(10px)", "blur(0px)", "blur(0px)", "blur(6px)"]
  );
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.1, 0.8, 1],
    [0, 1, 1, 0]
  );

  const lines = [
    ["Addis", "Ababa's", "trusted"],
    ["mobile", "destination"],
  ];

  return (
    <section
      ref={ref}
      className="relative flex min-h-[55vh] items-center justify-center overflow-hidden surface-bronze-glow grain py-16"
    >
      {/* organic moving background */}
      <motion.div
        style={{ y }}
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="absolute left-1/2 top-1/2 h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2 rounded-[60%_40%_55%_45%_/_50%_60%_40%_50%] opacity-50 blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, oklch(0.84 0.14 84 / 0.4), transparent 60%), radial-gradient(circle at 70% 70%, oklch(0.78 0.08 55 / 0.24), transparent 60%)",
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[45vh] w-[65vh] -translate-x-1/2 -translate-y-1/2 rounded-[45%_55%_40%_60%_/_60%_40%_55%_45%] opacity-30 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, oklch(0.86 0.015 250 / 0.35), transparent 65%)",
            animation: "float-y 9s ease-in-out infinite",
          }}
        />
      </motion.div>

      {/* ambient gold radiance pool behind the statement */}
      <div
        aria-hidden
        className="aura-gold pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2 rounded-full"
      />

      {/* hairline diagonal accents */}
      <div className="pointer-events-none absolute inset-0">
        <div className="divider-gold absolute left-0 top-1/3 w-full opacity-60" />
        <div className="divider-gold absolute bottom-1/3 left-0 w-full opacity-35" />
      </div>

      <motion.div
        style={{ scale, filter: blur, opacity }}
        className="relative z-10 px-6 text-center"
      >
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-6 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.4em] text-gold/90"
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/70" />
          ONE Mobile · 100% Trusted
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/70" />
        </motion.p>
        <h2 className="font-display text-[clamp(2.5rem,9vw,8rem)] font-light leading-[0.95] tracking-tight">
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, i) => (
                <motion.span
                  key={w}
                  initial={{ opacity: 0, y: 60, rotateX: -40 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true, margin: "-20%" }}
                  transition={{
                    delay: li * 0.4 + i * 0.1,
                    duration: 0.9,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mr-[0.22em] inline-block ${
                    w === "trusted"
                      ? "text-gold-gradient italic drop-shadow-[0_0_18px_oklch(0.84_0.14_76/0.25)]"
                      : w === "destination"
                        ? "text-jewel-gradient italic drop-shadow-[0_0_16px_oklch(0.78_0.15_70/0.22)]"
                        : "text-foreground"
                  }`}
                  style={{ transformOrigin: "bottom" }}
                >
                  {w}
                </motion.span>
              ))}
            </span>
          ))}
        </h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.9, duration: 0.8 }}
          className="mx-auto mt-8 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
        >
          iPhones, Samsung devices and premium mobile tech — with{" "}
          <span className="text-foreground">phone exchange</span>,{" "}
          <span className="text-foreground">weekly published prices</span> and{" "}
          <span className="text-foreground">same-day upgrades</span>.
        </motion.p>
      </motion.div>
    </section>
  );
}
