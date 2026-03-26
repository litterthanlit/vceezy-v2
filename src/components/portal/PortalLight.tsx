"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import TerminalButton from "@/components/ui/TerminalButton";

export default function PortalLight() {
  const router = useRouter();

  const handleEnter = useCallback(() => {
    router.push("/player");
  }, [router]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center relative px-6">
      {/* Subtle background gradient */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-bg via-bg to-accent-soft" />

      {/* Logo */}
      <motion.h1
        className="font-display text-[clamp(48px,10vw,96px)] font-bold tracking-tighter text-text-primary leading-none"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        VCEEZY
      </motion.h1>

      {/* Tagline */}
      <motion.p
        className="text-text-muted text-lg sm:text-xl mt-4 text-center max-w-md"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        A Universe of Sound
      </motion.p>

      {/* Subtitle */}
      <motion.p
        className="text-text-muted/70 text-sm mt-2 text-center max-w-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        Where fans don&apos;t just listen — they own the experience
      </motion.p>

      {/* Enter button */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="mt-10"
      >
        <TerminalButton variant="accent" size="md" onClick={handleEnter}>
          Enter
        </TerminalButton>
      </motion.div>

      {/* Bottom info */}
      <motion.div
        className="fixed bottom-0 left-0 right-0 border-t border-border px-6 py-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-text-muted">
          <div>
            <span className="text-text-secondary font-medium">Founded</span>
            <span className="ml-2">2021</span>
          </div>
          <div>
            <span className="text-text-secondary font-medium">Network</span>
            <span className="ml-2">Hedera</span>
          </div>
          <div>
            <span className="text-text-secondary font-medium">Collection</span>
            <span className="ml-2">1,111 NFTs</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
