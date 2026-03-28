"use client";

import { useReducedMotion } from "framer-motion";

export function useFadeUp(delay = 0) {
  const reduced = useReducedMotion();
  return {
    initial: reduced ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 20, filter: "blur(4px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, margin: "-80px" },
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 30,
      mass: 1,
      delay,
    },
  };
}
