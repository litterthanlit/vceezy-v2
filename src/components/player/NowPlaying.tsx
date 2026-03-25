"use client";

import { useRef } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import Waveform from "@/components/player/Waveform";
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

  const barRef = useRef<HTMLDivElement>(null);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  if (!currentTrack) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 p-8">
        <span className="text-text-muted text-[11px] tracking-[2px] uppercase">
          select a track from the archive
        </span>
      </div>
    );
  }

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-8">
      {/* Album art */}
      <div className="w-[160px] h-[160px] border border-border bg-accent/[0.03] flex items-center justify-center mb-4">
        <pre className="text-[8px] text-text-muted leading-tight select-none">
{`  ╔══════╗
  ║ ◉    ║
  ║   ♫  ║
  ║    ◉ ║
  ╚══════╝`}
        </pre>
      </div>

      {/* Waveform */}
      <Waveform isPlaying={isPlaying} className="my-6 h-10 w-60" />

      {/* Title */}
      <h2 className="font-heading text-2xl text-accent tracking-[3px]">
        {currentTrack.title}
      </h2>

      {/* Artist */}
      <p className="text-[9px] text-text-muted tracking-[4px] uppercase mt-1 mb-8">
        {currentTrack.artist}
      </p>

      {/* Progress bar */}
      <div className="flex items-center gap-3 w-full max-w-xs">
        <span className="tabular-nums text-[9px] text-text-muted">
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
          className="relative flex-1 h-[1px] bg-border cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-4"
        >
          <div
            className="absolute inset-y-0 left-0 bg-accent/40"
            style={{ width: `${progress * 100}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-[6px] h-[6px] bg-accent rounded-full -translate-x-1/2"
            style={{ left: `${progress * 100}%` }}
          />
        </div>
        <span className="tabular-nums text-[9px] text-text-muted">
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
          ⟨⟨
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause" : "Play"}
          className={cn(
            "flex items-center justify-center w-[44px] h-[44px] border border-border-active rounded-full text-accent hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          )}
        >
          {isPlaying ? "▮▮" : "▶"}
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Next track"
          className="text-text-muted hover:text-text-secondary transition-colors text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          ⟩⟩
        </button>
      </div>
    </div>
  );
}
