"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

export default function ScrollVideoHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Video starts at 50% scale, expands to full (80vh max-height)
  // scale transform is GPU-accelerated for smooth 60fps
  const scale = useTransform(scrollYProgress, [0, 0.8], [0.5, 1]);

  return (
    <div ref={containerRef} className="h-[250vh] relative z-0">
      <div className="sticky top-0 h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.45 }}
          animate={{ opacity: 1, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 100, damping: 30, delay: 0.1 }}
          style={{ scale }}
          className="will-change-transform"
        >
          <video
            src="/media/vceezy-hero.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            className="rounded-2xl border"
            style={{
              maxHeight: "80vh",
              width: "auto",
              maxWidth: "calc(100vw - 2rem)",
              borderColor: "var(--color-border)",
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
