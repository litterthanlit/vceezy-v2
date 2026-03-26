"use client";

import { useEffect } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { MOCK_TRACKS } from "@/data/tracks";
import { cn } from "@/lib/cn";

interface TrackListProps {
  layout?: "vertical" | "horizontal";
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TrackList({ layout = "vertical" }: TrackListProps) {
  const { playlist, currentTrack, play, setPlaylist } = usePlayer();

  useEffect(() => {
    if (playlist.length === 0) {
      setPlaylist(MOCK_TRACKS);
    }
  }, [playlist.length, setPlaylist]);

  const tracks = playlist.length > 0 ? playlist : MOCK_TRACKS;

  if (layout === "horizontal") {
    return (
      <div
        className="flex overflow-x-auto gap-2 p-3"
        style={{ scrollbarWidth: "none" }}
      >
        {tracks.map((track) => {
          const isActive = currentTrack?.id === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => play(track)}
              aria-label={`Play ${track.title}`}
              aria-pressed={isActive}
              className={cn(
                "px-3 py-2 border text-[12px] dark:text-[10px] whitespace-nowrap rounded-full dark:rounded-none transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                isActive
                  ? "bg-accent-soft rounded-xl dark:rounded-none dark:bg-transparent text-text-primary dark:text-accent border-border dark:border-accent/30"
                  : "border-border text-text-muted hover:text-text-secondary"
              )}
            >
              {track.title} · {formatTime(track.duration)}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <div className="text-xs text-text-muted font-medium dark:text-[9px] dark:tracking-[2px] dark:uppercase p-4 border-b border-border">
        <span className="dark:hidden">Tracks</span>
        <span className="hidden dark:inline">archive // tracks</span>
      </div>
      {tracks.map((track, index) => {
        const isActive = currentTrack?.id === track.id;
        return (
          <button
            key={track.id}
            type="button"
            onClick={() => play(track)}
            aria-label={`Play ${track.title}`}
            aria-pressed={isActive}
            className={cn(
              "flex items-center gap-3 px-4 py-3 border-b border-border/50 cursor-pointer hover:bg-accent-soft dark:hover:bg-accent/[0.03] transition-colors w-full text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-[-2px]",
              isActive && "bg-accent-soft dark:bg-accent/[0.05]"
            )}
          >
            <span className="tabular-nums text-xs dark:text-[9px] font-mono text-text-muted min-w-[18px]">
              {isActive ? "▶" : String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "text-sm dark:text-[11px] truncate flex-1",
                isActive ? "text-text-primary dark:text-accent font-medium dark:font-normal" : "text-text-secondary"
              )}
            >
              {track.title}
            </span>
            <span className="tabular-nums text-xs dark:text-[9px] font-mono text-text-muted ml-auto">
              {formatTime(track.duration)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
