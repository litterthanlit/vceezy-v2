"use client";

/**
 * PlayerBar
 *
 * Persistent mini player bar fixed at the bottom of the viewport.
 * Slides up from off-screen on first mount via Framer Motion AnimatePresence.
 *
 * Usage (place once in your root layout):
 *   <PlayerBar />
 *
 * Requires <PlayerProvider> to be present higher in the tree.
 */

import { useRef } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import type { MusicNFT } from "@/lib/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Maps rarity to a glow colour for the album art
const RARITY_GLOW: Record<MusicNFT["nft"]["rarity"], string> = {
  common:    "rgba(255,255,255,0.20)",
  rare:      "rgba(139, 92, 246, 0.55)",
  legendary: "rgba(0, 240, 255, 0.55)",
  cosmic:    "rgba(255, 0, 110, 0.60)",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function ControlButton({
  onClick,
  label,
  children,
  size = "md",
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex items-center justify-center rounded-full text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
      style={{ width: size === "md" ? 36 : 28, height: size === "md" ? 36 : 28 }}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.90 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
    >
      {children}
    </motion.button>
  );
}

function PlayPauseButton({
  isPlaying,
  onClick,
}: {
  isPlaying: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={isPlaying ? "Pause" : "Play"}
      className="flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      style={{
        width: 40,
        height: 40,
        background: "linear-gradient(135deg, rgba(0,240,255,0.20) 0%, rgba(0,240,255,0.08) 100%)",
        border: "1px solid rgba(0,240,255,0.45)",
        boxShadow: "0 0 12px rgba(0,240,255,0.30), 0 0 24px rgba(0,240,255,0.12)",
        color: "#00F0FF",
      }}
      whileHover={{
        scale: 1.08,
        boxShadow: "0 0 18px rgba(0,240,255,0.55), 0 0 36px rgba(0,240,255,0.22)",
      }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 400, damping: 18 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isPlaying ? "pause" : "play"}
          initial={{ opacity: 0, scale: 0.6, rotate: -15 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.6, rotate: 15 }}
          transition={{ duration: 0.15 }}
          className="flex items-center justify-center"
        >
          {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({
  currentTime,
  duration,
  onSeek,
}: {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    if (e.key === "ArrowRight") onSeek(Math.min(currentTime + 5, duration));
    if (e.key === "ArrowLeft") onSeek(Math.max(currentTime - 5, 0));
  };

  return (
    <div
      ref={barRef}
      role="slider"
      aria-label="Seek"
      aria-valuenow={Math.round(currentTime)}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="group relative flex-1 h-1 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
      style={{ background: "rgba(255,255,255,0.10)" }}
    >
      {/* Filled portion */}
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
        style={{
          width: `${progress * 100}%`,
          background: "linear-gradient(90deg, #00F0FF 0%, #8B5CF6 100%)",
          boxShadow: "0 0 6px rgba(0,240,255,0.50)",
        }}
      />
      {/* Thumb — visible on hover / focus */}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
        style={{
          left: `${progress * 100}%`,
          background: "#00F0FF",
          boxShadow: "0 0 8px rgba(0,240,255,0.8)",
        }}
      />
    </div>
  );
}

// ─── Volume control ───────────────────────────────────────────────────────────

function VolumeControl({
  volume,
  isMuted,
  onToggleMute,
  onSetVolume,
}: {
  volume: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onSetVolume: (v: number) => void;
}) {
  return (
    <div className="hidden sm:flex items-center gap-2">
      <motion.button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? "Unmute" : "Mute"}
        className="text-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </motion.button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.02}
        value={isMuted ? 0 : volume}
        onChange={(e) => onSetVolume(Number(e.target.value))}
        aria-label="Volume"
        className="w-16 h-1 accent-cyan-400 cursor-pointer"
        style={{ accentColor: "#00F0FF" }}
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    toggle,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
  } = usePlayer();

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.div
          key="player-bar"
          role="region"
          aria-label="Music player"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 32 }}
          className="fixed bottom-0 left-0 right-0 z-40"
          style={{
            height: 72,
            background: "rgba(6, 6, 17, 0.82)",
            backdropFilter: "blur(20px) saturate(1.5)",
            WebkitBackdropFilter: "blur(20px) saturate(1.5)",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 -4px 32px rgba(0,0,0,0.50), 0 -1px 0 rgba(0,240,255,0.06)",
          }}
        >
          {/* Progress bar sits flush at the very top edge of the bar */}
          <ProgressBar
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
          />

          <div className="flex items-center h-full px-3 sm:px-5 gap-3 sm:gap-4">
            {/* ── Album art ── */}
            <motion.div
              key={currentTrack.id}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="relative flex-shrink-0 rounded-lg overflow-hidden"
              style={{
                width: 48,
                height: 48,
                boxShadow: `0 0 12px ${RARITY_GLOW[currentTrack.nft.rarity]}, 0 0 24px ${RARITY_GLOW[currentTrack.nft.rarity]}`,
              }}
            >
              <Image
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                fill
                sizes="48px"
                className="object-cover"
              />
            </motion.div>

            {/* ── Track info ── */}
            <motion.div
              key={`info-${currentTrack.id}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, delay: 0.06 }}
              className="flex flex-col justify-center min-w-0 w-28 sm:w-40 flex-shrink-0"
            >
              <span
                className="text-sm font-semibold truncate font-display leading-tight"
                style={{ color: "#FAFAFA" }}
              >
                {currentTrack.title}
              </span>
              <span
                className="text-xs truncate font-body"
                style={{ color: "rgba(250,250,250,0.50)" }}
              >
                {currentTrack.artist}
              </span>
            </motion.div>

            {/* ── Playback controls ── */}
            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 mx-auto sm:mx-0">
              <ControlButton onClick={previous} label="Previous track" size="sm">
                <SkipBack size={16} />
              </ControlButton>

              <PlayPauseButton isPlaying={isPlaying} onClick={toggle} />

              <ControlButton onClick={next} label="Next track" size="sm">
                <SkipForward size={16} />
              </ControlButton>
            </div>

            {/* ── Time display ── */}
            <div
              className="hidden md:flex items-center gap-1 text-xs tabular-nums font-body flex-shrink-0"
              style={{ color: "rgba(250,250,250,0.45)" }}
            >
              <span style={{ color: "rgba(0,240,255,0.85)" }}>{formatTime(currentTime)}</span>
              <span>/</span>
              <span>{formatTime(duration)}</span>
            </div>

            {/* ── Volume ── */}
            <div className="ml-auto flex-shrink-0">
              <VolumeControl
                volume={volume}
                isMuted={isMuted}
                onToggleMute={toggleMute}
                onSetVolume={setVolume}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PlayerBar;
