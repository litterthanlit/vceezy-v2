"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { Howl } from "howler";
import type { MusicNFT } from "@/lib/types";

// ─── Tone generator fallback ──────────────────────────────────────────────────
// Generate a musical tone as a WAV data URI when real audio files are absent.
// Each track gets a unique note based on its index in the playlist.

const NOTES = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25]; // C4-C5

function generateToneWav(frequency: number, durationSec: number = 30, sampleRate: number = 44100): string {
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2; // 16-bit = 2 bytes per sample
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // WAV header
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  // Generate sine wave with fade in/out
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let amp = Math.sin(2 * Math.PI * frequency * t) * 0.3;
    // Fade in first 0.05s, fade out last 0.05s
    const fadeIn = Math.min(1, (i / sampleRate) / 0.05);
    const fadeOut = Math.min(1, ((numSamples - i) / sampleRate) / 0.05);
    amp *= fadeIn * fadeOut;
    view.setInt16(44 + i * 2, Math.floor(amp * 32767), true);
  }

  // Convert to base64 data URI
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return "data:audio/wav;base64," + btoa(binary);
}

const toneCache = new Map<number, string>();

function resolveAudioUrl(track: MusicNFT, playlist: MusicNFT[]): string {
  // If it's a real URL (not /audio/ placeholder), use it
  if (track.audioUrl && !track.audioUrl.startsWith("/audio/")) {
    return track.audioUrl;
  }
  // Generate a tone for this track
  const idx = playlist.findIndex((t) => t.id === track.id);
  const noteIdx = (idx >= 0 ? idx : 0) % NOTES.length;
  if (!toneCache.has(noteIdx)) {
    toneCache.set(noteIdx, generateToneWav(NOTES[noteIdx], Math.min(track.duration, 30)));
  }
  return toneCache.get(noteIdx)!;
}

// ─── State / context types ────────────────────────────────────────────────────

interface PlayerState {
  currentTrack: MusicNFT | null;
  playlist: MusicNFT[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
}

interface PlayerActions {
  play: (track?: MusicNFT) => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setPlaylist: (tracks: MusicNFT[]) => void;
}

export type PlayerContextValue = PlayerState & PlayerActions;

// ─── Context ──────────────────────────────────────────────────────────────────

const PlayerContext = createContext<PlayerContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

interface PlayerProviderProps {
  children: ReactNode;
}

export function PlayerProvider({ children }: PlayerProviderProps) {
  const [currentTrack, setCurrentTrack] = useState<MusicNFT | null>(null);
  const [playlist, setPlaylistState] = useState<MusicNFT[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);

  // Refs so callbacks always see fresh values without re-creating them
  const howlRef = useRef<Howl | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentTrackRef = useRef<MusicNFT | null>(null);
  const playlistRef = useRef<MusicNFT[]>([]);
  const isPlayingRef = useRef(false);
  const volumeRef = useRef(0.8);
  const isMutedRef = useRef(false);

  // Keep refs in sync
  currentTrackRef.current = currentTrack;
  playlistRef.current = playlist;
  isPlayingRef.current = isPlaying;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  // ── RAF time loop ──────────────────────────────────────────────────────────

  const startRaf = useCallback(() => {
    const tick = () => {
      const h = howlRef.current;
      if (h && isPlayingRef.current) {
        const t = h.seek() as number;
        if (typeof t === "number" && !isNaN(t)) {
          setCurrentTime(t);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // ── Load + play a track ────────────────────────────────────────────────────

  const loadAndPlay = useCallback(
    (track: MusicNFT) => {
      // Tear down previous Howl
      if (howlRef.current) {
        howlRef.current.stop();
        howlRef.current.unload();
        howlRef.current = null;
      }
      stopRaf();

      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(track.duration); // optimistic; corrected on load

      const audioSrc = resolveAudioUrl(track, playlistRef.current);
      const h = new Howl({
        src: [audioSrc],
        html5: true,
        volume: isMutedRef.current ? 0 : volumeRef.current,
        onload() {
          // Use real duration if Howler managed to parse it
          const d = h.duration();
          if (d && d > 0) setDuration(d);
        },
        onloaderror() {
          // Fall back gracefully — use track.duration as display value
          setDuration(track.duration);
        },
        onplay() {
          setIsPlaying(true);
          startRaf();
        },
        onpause() {
          setIsPlaying(false);
          stopRaf();
        },
        onstop() {
          setIsPlaying(false);
          setCurrentTime(0);
          stopRaf();
        },
        onend() {
          setIsPlaying(false);
          setCurrentTime(0);
          stopRaf();
          // Auto-advance to next track
          const pl = playlistRef.current;
          const ct = currentTrackRef.current;
          if (pl.length > 1 && ct) {
            const idx = pl.findIndex((t) => t.id === ct.id);
            if (idx !== -1 && idx < pl.length - 1) {
              loadAndPlay(pl[idx + 1]);
            }
          }
        },
        onseek() {
          const t = h.seek() as number;
          if (typeof t === "number" && !isNaN(t)) setCurrentTime(t);
        },
      });

      howlRef.current = h;
      h.play();
    },
    [startRaf, stopRaf]
  );

  // ── Actions ────────────────────────────────────────────────────────────────

  const play = useCallback(
    (track?: MusicNFT) => {
      if (track) {
        loadAndPlay(track);
        return;
      }
      // Resume current
      const h = howlRef.current;
      if (h && !isPlayingRef.current) {
        h.play();
      } else if (!h && currentTrackRef.current) {
        loadAndPlay(currentTrackRef.current);
      }
    },
    [loadAndPlay]
  );

  const pause = useCallback(() => {
    howlRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    if (isPlayingRef.current) {
      howlRef.current?.pause();
    } else if (howlRef.current) {
      howlRef.current.play();
    } else if (currentTrackRef.current) {
      loadAndPlay(currentTrackRef.current);
    }
  }, [loadAndPlay]);

  const next = useCallback(() => {
    const pl = playlistRef.current;
    const ct = currentTrackRef.current;
    if (!pl.length) return;
    if (!ct) {
      loadAndPlay(pl[0]);
      return;
    }
    const idx = pl.findIndex((t) => t.id === ct.id);
    const nextTrack = pl[(idx + 1) % pl.length];
    loadAndPlay(nextTrack);
  }, [loadAndPlay]);

  const previous = useCallback(() => {
    const pl = playlistRef.current;
    const ct = currentTrackRef.current;
    if (!pl.length) return;
    if (!ct) {
      loadAndPlay(pl[0]);
      return;
    }
    const idx = pl.findIndex((t) => t.id === ct.id);
    // If more than 3 s in, restart current track; otherwise go to previous
    const h = howlRef.current;
    const pos = h ? (h.seek() as number) : 0;
    if (pos > 3) {
      h?.seek(0);
      setCurrentTime(0);
      return;
    }
    const prevTrack = pl[(idx - 1 + pl.length) % pl.length];
    loadAndPlay(prevTrack);
  }, [loadAndPlay]);

  const seek = useCallback((time: number) => {
    const h = howlRef.current;
    if (h) {
      h.seek(time);
      setCurrentTime(time);
    } else {
      setCurrentTime(time);
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    if (howlRef.current && !isMutedRef.current) {
      howlRef.current.volume(clamped);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    setIsMuted(next);
    isMutedRef.current = next;
    if (howlRef.current) {
      howlRef.current.volume(next ? 0 : volumeRef.current);
    }
  }, []);

  const setPlaylist = useCallback((tracks: MusicNFT[]) => {
    setPlaylistState(tracks);
    playlistRef.current = tracks;
  }, []);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      stopRaf();
      howlRef.current?.stop();
      howlRef.current?.unload();
    };
  }, [stopRaf]);

  // ── Context value ──────────────────────────────────────────────────────────

  const value: PlayerContextValue = {
    currentTrack,
    playlist,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    play,
    pause,
    toggle,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    setPlaylist,
  };

  return (
    <PlayerContext.Provider value={value}>
      {children}
    </PlayerContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used inside <PlayerProvider>");
  }
  return ctx;
}
