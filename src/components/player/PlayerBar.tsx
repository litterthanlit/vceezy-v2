"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePlayer } from "@/hooks/usePlayer";
import { StatusText } from "@/components/ui/StatusText";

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
        <div className="flex items-center px-5 h-13 gap-4 max-w-7xl mx-auto dark:mx-0">
          {/* Status */}
          <StatusText cursor>
            {isPlaying ? "▶ playing" : "▮▮ paused"}
          </StatusText>

          {/* Track name */}
          <span className="text-sm dark:text-[10px] text-text-secondary truncate">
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
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden"><path d="M4 4h2v12H4V4zm12 6L8 16V4l8 6z" /></svg>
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
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden"><rect x="3" y="2" width="4" height="12" rx="1" /><rect x="9" y="2" width="4" height="12" rx="1" /></svg>
                  <span className="hidden dark:inline">▮▮</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden"><path d="M4 2l10 6-10 6V2z" /></svg>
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
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden"><path d="M14 4h2v12h-2V4zM4 10l8-6v12l-8-6z" /></svg>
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
