"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePlayer } from "@/hooks/usePlayer";
import { StatusText } from "@/components/ui/StatusText";

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    volume,
    toggle,
    next,
    previous,
  } = usePlayer();
  const reduceMotion = useReducedMotion();

  if (!currentTrack) return null;

  // Build a simple volume bar: filled blocks + empty blocks
  const filledBlocks = Math.round(volume * 6);
  const emptyBlocks = 6 - filledBlocks;
  const volumeBar = "█".repeat(filledBlocks) + "░".repeat(emptyBlocks);

  return (
    <AnimatePresence>
      <motion.div
        key="player-bar"
        role="region"
        aria-label="Music player"
        initial={{ y: reduceMotion ? 0 : 56, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduceMotion ? 0 : 56, opacity: 0 }}
        transition={{ type: "spring", stiffness: 340, damping: 32 }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-bg border-t border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center px-5 h-14 gap-4">
          {/* Status */}
          <StatusText cursor>
            {isPlaying ? "▶ playing" : "▮▮ paused"}
          </StatusText>

          {/* Track name */}
          <span className="text-[10px] text-text-secondary truncate">
            {currentTrack.title}
          </span>

          {/* Controls */}
          <div className="ml-auto flex items-center gap-3 text-text-muted text-[11px]">
            <button
              type="button"
              onClick={previous}
              aria-label="Previous track"
              className="hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              ⟨⟨
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              {isPlaying ? "▮▮" : "▶"}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              ⟩⟩
            </button>
          </div>

          {/* Volume */}
          <span className="text-[9px] text-text-muted">
            vol {volumeBar}
          </span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
