"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePlayer } from "@/hooks/usePlayer";
import { StatusText } from "@/components/ui/StatusText";
import { Icon } from "@/components/icons";

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    volume,
    currentTime,
    duration,
    toggle,
    next,
    previous,
    seek,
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
        className="fixed bottom-0 left-0 right-0 z-40 bg-bg/80 backdrop-blur-lg dark:backdrop-blur-none dark:bg-bg border-t border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {/* Progress bar */}
        <div
          className="h-1 w-full cursor-pointer group"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = (e.clientX - rect.left) / rect.width;
            seek(pct * duration);
          }}
          role="slider"
          aria-label="Seek"
          aria-valuenow={Math.round(currentTime)}
          aria-valuemax={Math.round(duration)}
        >
          <div className="h-full bg-border relative">
            <div
              className="absolute inset-y-0 left-0 bg-text-primary/60 group-hover:bg-text-primary transition-colors"
              style={{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : "0%" }}
            />
          </div>
        </div>
        <div className="flex items-center px-5 h-13 gap-4 max-w-7xl mx-auto dark:mx-auto">
          {/* Status */}
          <StatusText cursor>
            {isPlaying ? "▶ playing" : "▮▮ paused"}
          </StatusText>

          {/* Track name */}
          <span className="text-sm dark:text-sm text-text-secondary truncate">
            {currentTrack.title}
          </span>

          {/* Controls */}
          <div className="ml-auto flex items-center gap-1 text-text-muted text-[11px]">
            <button
              type="button"
              onClick={previous}
              aria-label="Previous track"
              className="p-2 hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <Icon name="previous" size={16} className="dark:hidden" />
              <span className="hidden dark:inline">⟨⟨</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="p-2 hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              {isPlaying ? (
                <>
                  <Icon name="pause" size={16} className="dark:hidden" />
                  <span className="hidden dark:inline">▮▮</span>
                </>
              ) : (
                <>
                  <Icon name="play" size={16} className="dark:hidden" />
                  <span className="hidden dark:inline">▶</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="p-2 hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <Icon name="next" size={16} className="dark:hidden" />
              <span className="hidden dark:inline">⟩⟩</span>
            </button>
          </div>

          {/* Volume */}
          <span className="text-[9px] text-text-muted hidden dark:inline">
            vol {volumeBar}
          </span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
