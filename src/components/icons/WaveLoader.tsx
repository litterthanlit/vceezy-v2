"use client";

import { motion, useReducedMotion } from "framer-motion";
import { iconPaths } from "./icon-paths";
import { cn } from "@/lib/cn";

// The vceezy mark is stored outer → inner, two paths (left, right) per ring.
const MARK = iconPaths.vceezy;
const RINGS = Array.from({ length: MARK.length / 2 }, (_, i) => [MARK[i * 2], MARK[i * 2 + 1]] as const);

/**
 * Loading indicator: the logo's rings light up from the source outward,
 * like a signal being sent. Under reduced motion it holds still at a
 * mid-tone so it still reads as "busy" without movement.
 */
export function WaveLoader({
  size = 24,
  label = "Loading",
  className,
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const last = RINGS.length - 1;

  return (
    <span role="status" aria-live="polite" className={cn("inline-flex", className)}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
        {RINGS.map(([left, right], i) => (
          <motion.g
            key={i}
            initial={{ opacity: 0.18, filter: "blur(0px)" }}
            animate={reduced ? { opacity: 0.6 } : { opacity: 1, filter: ["blur(1px)", "blur(0px)"] }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 100,
                    damping: 30,
                    repeat: Infinity,
                    repeatType: "reverse",
                    // innermost ring fires first; two stagger steps per ring
                    // so the outward travel is visible at loader speed
                    delay: (last - i) * 2 * 0.08,
                  }
            }
          >
            <path d={left} fillRule="evenodd" />
            <path d={right} fillRule="evenodd" />
          </motion.g>
        ))}
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export default WaveLoader;
