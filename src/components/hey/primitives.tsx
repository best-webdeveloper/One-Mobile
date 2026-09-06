"use client";

import { motion, useInView, type Variants } from "framer-motion";
import { useRef, type ReactNode } from "react";

const defaultVariants: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" },
};

/** Reveal-on-scroll wrapper. */
export function Reveal({
  children,
  className,
  delay = 0,
  variants = defaultVariants,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variants?: Variants;
  as?: "div" | "section" | "li" | "span";
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-12% 0px -10% 0px" });
  const MotionTag = motion[as] as typeof motion.div;
  return (
    <MotionTag
      ref={ref}
      className={className}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={variants}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionTag>
  );
}

/** Eyebrow label with metal gradient rules. */
export function Eyebrow({
  children,
  align = "left",
}: {
  children: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div
      className={`flex items-center gap-2.5 ${
        align === "center" ? "justify-center" : ""
      }`}
    >
      <span className="eyebrow-rule h-px w-8" />
      <span className="text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-gold">
        {children}
      </span>
      <span className="eyebrow-rule eyebrow-rule-r h-px w-8" />
    </div>
  );
}

/** Big display heading with optional decorative index. */
export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  align = "left",
  index,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "left" | "center";
  index?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-3 ${
        align === "center" ? "items-center text-center" : "items-start"
      }`}
    >
      {index && (
        <span className="font-mono text-[0.6rem] font-medium tracking-[0.25em] text-gold/60">
          {index}
        </span>
      )}
      {eyebrow && <Eyebrow align={align}>{eyebrow}</Eyebrow>}
      <h2 className="font-display text-[clamp(1.75rem,6vw,3.5rem)] font-bold leading-[1.02] tracking-tight text-foreground text-balance">
        {title}
      </h2>
      {subtitle && (
        <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
}
