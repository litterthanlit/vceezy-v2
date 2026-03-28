"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

export default function ScrollVideoHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showIntro, setShowIntro] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    setMounted(true);
    // Only show intro fade-in if starting at the top
    if (window.scrollY < 100) {
      setShowIntro(true);
    }
  }, []);

  // Phase 1 (0–0.45): Video expands from 50% → 100%
  // Phase 2 (0.45–0.55): Hold at full size
  // Phase 3 (0.55–1.0): Shrink and move to top-right corner
  const scale = useTransform(scrollYProgress, [0, 0.45, 0.55, 1], [0.5, 1, 1, 0.22]);

  // Translate to top-right corner — tight against menu bar
  const x = useTransform(scrollYProgress, [0.55, 1], ["0%", "145%"]);
  const y = useTransform(scrollYProgress, [0.55, 1], ["0%", "-95%"]);

  // Border radius
  const borderRadius = useTransform(scrollYProgress, [0, 0.55, 1], [16, 16, 10]);

  return (
    <div ref={containerRef} className="h-[400vh] relative z-0">
      <div className="sticky top-0 h-screen flex items-center justify-center">
        <motion.div
          initial={showIntro ? { opacity: 0 } : undefined}
          animate={mounted ? { opacity: 1 } : undefined}
          transition={{ duration: 0.5 }}
          style={{ scale, x, y, borderRadius, borderColor: "var(--color-border)" }}
          className="will-change-transform overflow-hidden border"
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
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
