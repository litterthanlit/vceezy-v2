"use client";

import { useRef } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useWallet } from "@/hooks/useWallet";
import { useOwnsLostTape } from "@/hooks/useOwnsLostTape";
import Waveform from "@/components/player/Waveform";
import CassetteTape from "@/components/player/CassetteTape";
import { cn } from "@/lib/cn";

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

  // Show the animated cassette when:
  //   1. Wallet is connected
  //   2. User owns at least one Lost Tape NFT
  //   3. The current track is from the Lost Tapes collection
  const isLostTapesTrack =
    currentTrack?.attributes.some(
      (a) => a.trait === "Collection" && a.value === "Lost Tapes"
    ) ?? false;

  // Show cassette for any Lost Tapes track (wallet check comes later with real token ID)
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
        <span className="text-text-muted text-sm dark:text-[11px] tracking-normal dark:tracking-[2px] dark:uppercase">
          <span className="dark:hidden">Select a track to play</span>
          <span className="hidden dark:inline">select a track from the archive</span>
        </span>
      </div>
    );
  }

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-8">
      {/* Album art / cassette */}
      {showCassette ? (
        // Lost Tapes: animated SVG cassette with per-stem color
        <div className="mb-4">
          <CassetteTape
            stem={currentTrack.stem ?? "full-stack"}
            isPlaying={isPlaying}
            size={200}
          />
        </div>
      ) : (
        // Standard album art placeholder (non-Lost-Tapes tracks)
        <div className="w-[200px] h-[200px] dark:w-[160px] dark:h-[160px] border border-border bg-accent-soft dark:bg-accent/[0.03] rounded-2xl dark:rounded-none flex items-center justify-center mb-4">
          {/* Light mode: track title placeholder */}
          <span className="text-text-muted text-sm dark:hidden">{currentTrack.title}</span>
          {/* Dark mode: ASCII cassette art */}
          <pre className="text-[8px] text-text-muted leading-tight select-none hidden dark:block">
{`  ╔══════╗
  ║ ◉    ║
  ║   ♫  ║
  ║    ◉ ║
  ╚══════╝`}
          </pre>
        </div>
      )}

      {/* Waveform */}
      <Waveform isPlaying={isPlaying} className="my-6 h-10 w-60" />

      {/* Title */}
      <h2 className="font-heading text-2xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px]">
        {currentTrack.title}
      </h2>

      {/* Artist */}
      <p className="text-sm dark:text-[9px] text-text-muted tracking-normal dark:tracking-[4px] dark:uppercase mt-1 mb-8">
        {currentTrack.artist}
      </p>

      {/* Progress bar */}
      <div className="flex items-center gap-3 w-full max-w-xs">
        <span className="tabular-nums text-xs dark:text-[9px] font-mono text-text-muted">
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
          className="relative flex-1 h-1 dark:h-[1px] bg-border cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-4"
        >
          <div
            className="absolute inset-y-0 left-0 bg-text-primary dark:bg-accent/40 rounded-full dark:rounded-none"
            style={{ width: `${progress * 100}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 dark:w-[6px] dark:h-[6px] bg-text-primary dark:bg-accent rounded-full -translate-x-1/2"
            style={{ left: `${progress * 100}%` }}
          />
        </div>
        <span className="tabular-nums text-xs dark:text-[9px] font-mono text-text-muted">
          {formatTime(duration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-6 mt-8">
        <button
          type="button"
          onClick={previous}
          aria-label="Previous track"
          className="text-text-muted hover:text-text-secondary transition-colors text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden"><path d="M4 4h2v12H4V4zm12 6L8 16V4l8 6z" /></svg>
          <span className="hidden dark:inline">⟨⟨</span>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause" : "Play"}
          className={cn(
            "flex items-center justify-center w-12 h-12 dark:w-[44px] dark:h-[44px] rounded-full bg-text-primary text-bg dark:bg-transparent dark:text-accent dark:border dark:border-border-active hover:opacity-80 dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          )}
        >
          {isPlaying ? (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden"><rect x="3" y="2" width="4" height="12" rx="1" /><rect x="9" y="2" width="4" height="12" rx="1" /></svg>
              <span className="hidden dark:inline">▮▮</span>
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden"><path d="M4 2l10 6-10 6V2z" /></svg>
              <span className="hidden dark:inline">▶</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Next track"
          className="text-text-muted hover:text-text-secondary transition-colors text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden"><path d="M14 4h2v12h-2V4zM4 10l8-6v12l-8-6z" /></svg>
          <span className="hidden dark:inline">⟩⟩</span>
        </button>
      </div>
    </div>
  );
}
