"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { usePlayer } from "@/hooks/usePlayer";
import { useWallet } from "@/hooks/useWallet";
import { useOwnsLostTape } from "@/hooks/useOwnsLostTape";
import CassetteTape from "@/components/player/CassetteTape";
import Waveform from "@/components/player/Waveform";

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function NowPlaying() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    toggle,
    next,
    previous,
    seek,
  } = usePlayer();

  const { isConnected } = useWallet();
  const { ownsLostTape } = useOwnsLostTape();

  const barRef = useRef<HTMLDivElement>(null);

  const isLostTapesTrack =
    currentTrack?.attributes.some(
      (a) => a.trait === "Collection" && a.value === "Lost Tapes"
    ) ?? false;

  const showCassette = isLostTapesTrack;

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  if (!currentTrack) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 p-8">
        <span className="text-text-muted text-sm">
          Select a track to play
        </span>
      </div>
    );
  }

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-8">
      {/* Album art / cassette */}
      {showCassette ? (
        <div className="mb-6">
          <CassetteTape
            stem={currentTrack.stem ?? "full-stack"}
            isPlaying={isPlaying}
            size={220}
          />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: 100, damping: 30 }}
          className="w-[220px] h-[220px] border border-black/[0.04] dark:border-border bg-white dark:bg-accent/[0.03] rounded-3xl dark:rounded-none flex items-center justify-center mb-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none"
        >
          <span className="text-text-muted text-sm dark:text-sm dark:uppercase dark:tracking-[2px]">{currentTrack.title}</span>
        </motion.div>
      )}

      {/* Waveform */}
      <Waveform isPlaying={isPlaying} className="my-4 h-10 w-60" />

      {/* Title */}
      <h2 className="font-heading text-xl dark:text-2xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px] text-center">
        {currentTrack.title}
      </h2>

      {/* Artist */}
      <p className="text-sm dark:text-sm dark:uppercase dark:tracking-[2px] text-text-muted mt-1 mb-8">
        {currentTrack.artist}
      </p>

      {/* Progress bar */}
      <div className="flex items-center gap-3 w-full max-w-xs">
        <span className="tabular-nums text-xs dark:text-sm font-mono text-text-muted w-8 text-right">
          {formatTime(currentTime)}
        </span>
        <div
          ref={barRef}
          role="slider"
          aria-label="Seek"
          aria-valuenow={Math.round(currentTime)}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          tabIndex={0}
          onClick={handleSeek}
          className="relative flex-1 h-1 dark:h-px bg-black/[0.06] dark:bg-accent/[0.15] rounded-full dark:rounded-none cursor-pointer group"
        >
          <div
            className="absolute inset-y-0 left-0 bg-text-primary dark:bg-accent rounded-full dark:rounded-none"
            style={{ width: `${progress * 100}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 size-3 dark:size-2 bg-text-primary dark:bg-accent rounded-full dark:rounded-none -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ left: `${progress * 100}%` }}
          />
        </div>
        <span className="tabular-nums text-xs dark:text-sm font-mono text-text-muted w-8">
          {formatTime(duration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-8 mt-8">
        {/* Previous */}
        <button
          type="button"
          onClick={previous}
          aria-label="Previous track"
          className="p-2 text-text-muted hover:text-text-primary dark:hover:text-accent transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M18 18l-8.5-6L18 6zm-10 0h-2V6h2z" />
          </svg>
        </button>

        {/* Play/Pause */}
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="flex items-center justify-center size-12 dark:size-10 rounded-full dark:rounded-none bg-text-primary text-white dark:bg-transparent dark:border dark:border-accent/40 dark:text-accent hover:bg-text-primary/85 dark:hover:border-accent/70 dark:hover:bg-accent/[0.06] active:scale-95 dark:active:scale-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-text-primary/30 dark:focus-visible:ring-accent/30 focus-visible:ring-offset-2"
        >
          {isPlaying ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7L8 5z" />
            </svg>
          )}
        </button>

        {/* Next */}
        <button
          type="button"
          onClick={next}
          aria-label="Next track"
          className="p-2 text-text-muted hover:text-text-primary dark:hover:text-accent transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6l8.5 6L6 18zm10 0h2v12h-2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
