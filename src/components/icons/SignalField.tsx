"use client";

import { motion, useReducedMotion } from "framer-motion";
import { signalFieldRings } from "./signal-field-paths";
import { cn } from "@/lib/cn";

/**
 * Decorative background: the waves logo extended outward ring by ring.
 * Sits behind hero or section content — give the parent `relative` and
 * `overflow-hidden`. Colour comes from `currentColor`; keep it quiet,
 * e.g. `text-text-primary/[0.06]`.
 *
 * Rings fade up from the centre outward on first view and attenuate with
 * distance, the way a signal does.
 */
export function SignalField({
  className,
  animate = true,
}: {
  className?: string;
  /** Set false for a static field (it is also static under reduced motion). */
  animate?: boolean;
}) {
  const reduced = useReducedMotion();
  const still = reduced || !animate;
  const count = signalFieldRings.length;

  return (
    <svg
      viewBox="0 0 1200 600"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 h-full w-full select-none", className)}
    >
      {signalFieldRings.map((pair, i) => {
        const opacity = 1 - (i / count) * 0.75;
        return (
          <motion.g
            key={i}
            initial={still ? false : { opacity: 0, y: 20, filter: "blur(4px)" }}
            whileInView={{ opacity, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: still ? 0 : i * 0.08 }}
            style={still ? { opacity } : undefined}
          >
            <path d={pair[0]} />
            <path d={pair[1]} />
          </motion.g>
        );
      })}
    </svg>
  );
}

export default SignalField;
