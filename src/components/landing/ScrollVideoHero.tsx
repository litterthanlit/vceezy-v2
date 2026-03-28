"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

export default function ScrollVideoHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Phase 1 (0–0.45): Video expands from 50% → 100%
  // Phase 2 (0.45–0.55): Hold at full size briefly
  // Phase 3 (0.55–1.0): Shrink and move to top-right corner
  const scale = useTransform(scrollYProgress, [0, 0.45, 0.55, 1], [0.5, 1, 1, 0.22]);

  // Translate to top-right corner during Phase 3
  const x = useTransform(scrollYProgress, [0.55, 1], ["0%", "130%"]);
  const y = useTransform(scrollYProgress, [0.55, 1], ["0%", "-85%"]);

  // Border radius gets tighter as it shrinks to PiP
  const borderRadius = useTransform(scrollYProgress, [0.55, 1], [16, 8]);

  return (
    <div ref={containerRef} className="h-[400vh] relative z-0">
      <div className="sticky top-0 h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.45 }}
          animate={{ opacity: 1, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 100, damping: 30, delay: 0.1 }}
          style={{ scale, x, y }}
          className="will-change-transform"
        >
          <motion.video
            src="/media/vceezy-hero.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            className="border"
            style={{
              maxHeight: "80vh",
              width: "auto",
              maxWidth: "calc(100vw - 2rem)",
              borderColor: "var(--color-border)",
              borderRadius,
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
