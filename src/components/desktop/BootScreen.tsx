"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import VceezyLogo from "@/components/layout/VceezyLogo";

interface BootScreenProps {
  onComplete: () => void;
}

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Check sessionStorage — skip boot on return visits
    if (typeof window !== "undefined") {
      const hasBooted = sessionStorage.getItem("vceezy-booted");
      if (hasBooted) {
        setVisible(false);
        onComplete();
        return;
      }
    }

    // Animate progress from 0 to 100 over ~2.4 seconds
    const startTime = performance.now();
    const duration = 2400;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);

      if (pct < 100) {
        requestAnimationFrame(tick);
      } else {
        // Short pause then fade out
        setTimeout(() => {
          setVisible(false);
          sessionStorage.setItem("vceezy-booted", "1");
          setTimeout(onComplete, 500);
        }, 300);
      }
    };

    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 100, damping: 30 }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: 0.1 }}
            className="flex flex-col items-center gap-8"
          >
            {/* Logo */}
            <div className="[&>svg]:h-[48px] [&>svg]:w-auto text-[--color-text-primary]">
              <VceezyLogo className="text-[--color-text-primary]" />
            </div>

            {/* Progress bar */}
            <div className="w-[200px] flex flex-col items-center gap-3">
              <div className="w-full h-[3px] bg-black/[0.06] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[--color-text-primary] rounded-full origin-left"
                  style={{ scaleX: progress / 100, transformOrigin: "left" }}
                  transition={{ type: "spring", stiffness: 60, damping: 20 }}
                />
              </div>
              <span className="text-[12px] text-[--color-text-muted] font-mono tracking-wider">
                Starting up...
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
