"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

export default function ScrollVideoHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Phase 1 (0–0.4): Video expands from 50% → 100%
  // Phase 2 (0.4–0.5): Hold at full size
  // Phase 3 (0.5–0.9): Shrink and slide to top-right corner
  const scale = useTransform(scrollYProgress, [0, 0.4, 0.5, 0.9, 1], [0.5, 1, 1, 0.18, 0.18]);
  const translateX = useTransform(scrollYProgress, [0.5, 0.9], ["0%", "155%"]);
  const translateY = useTransform(scrollYProgress, [0.5, 0.9], ["0%", "-100%"]);
  const borderRadius = useTransform(scrollYProgress, [0.5, 0.9], [16, 8]);

  return (
    <div ref={containerRef} className="h-[500vh] relative z-0">
      <div className="sticky top-0 h-screen flex items-center justify-center">
        {/* Outer wrapper — handles entrance animation only */}
        <motion.div
          initial={{ opacity: 0, x: "-60vw" }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 60, damping: 20, mass: 1.2, delay: 0.1 }}
        >
          {/* Inner wrapper — handles scroll-driven transforms */}
          <motion.div
            style={{ scale, x: translateX, y: translateY }}
            className="will-change-transform"
          >
            <motion.div
              style={{ borderRadius }}
              className="overflow-hidden border"
            >
              <video
                src="/media/vceezy-hero.mp4"
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                style={{
                  maxHeight: "80vh",
                  width: "auto",
                  maxWidth: "calc(100vw - 2rem)",
                  display: "block",
                  borderColor: "var(--color-border)",
                }}
              />
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
