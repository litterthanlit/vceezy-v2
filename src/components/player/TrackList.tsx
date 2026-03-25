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
                "px-3 py-2 border text-[10px] whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                isActive
                  ? "border-accent/30 text-accent"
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
      <div className="text-[9px] tracking-[2px] text-text-muted uppercase p-4 border-b border-border">
        archive // tracks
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
              "flex items-center gap-3 px-4 py-3 border-b border-border/50 cursor-pointer hover:bg-accent/[0.03] transition-colors w-full text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-[-2px]",
              isActive && "bg-accent/[0.05]"
            )}
          >
            <span className="tabular-nums text-[9px] text-text-muted min-w-[18px]">
              {isActive ? "▶" : String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "text-[11px] truncate flex-1",
                isActive ? "text-accent" : "text-text-secondary"
              )}
            >
              {track.title}
            </span>
            <span className="tabular-nums text-[9px] text-text-muted ml-auto">
              {formatTime(track.duration)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
