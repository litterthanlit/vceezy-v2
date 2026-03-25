"use client";

/**
 * Waveform
 *
 * Canvas-based animated waveform visualiser.
 * - Playing: bars animate with a flowing sine-wave height variation.
 * - Paused:  bars collapse to a low resting state.
 * - Colour:  gradient from cyan (#00F0FF) to purple (#8B5CF6).
 *
 * Usage:
 *   <Waveform isPlaying={isPlaying} currentTime={currentTime} />
 *   <Waveform isPlaying={isPlaying} width={300} height={48} barCount={30} />
 */

import { useRef, useEffect } from "react";

// ─── Props ────────────────────────────────────────────────────────────────────

interface WaveformProps {
  isPlaying: boolean;
  /** Used as a seed so bars shift position as track progresses */
  currentTime?: number;
  width?: number;
  height?: number;
  /** Number of bars to draw (default 48) */
  barCount?: number;
  className?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const BAR_GAP_RATIO = 0.35; // gap as a fraction of bar width
const MIN_BAR_HEIGHT_RATIO = 0.08; // resting height as fraction of canvas height
const MAX_BAR_HEIGHT_RATIO = 0.92;
const PLAY_SPEED = 2.4; // radians / second for the wave

// ─── Component ────────────────────────────────────────────────────────────────

export function Waveform({
  isPlaying,
  currentTime = 0,
  width = 200,
  height = 48,
  barCount = 48,
  className = "",
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const startTsRef = useRef<number | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const currentTimeRef = useRef(currentTime);

  // Keep refs in sync without re-triggering the animation effect
  isPlayingRef.current = isPlaying;
  currentTimeRef.current = currentTime;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const totalBarWidth = width / barCount;
    const barW = totalBarWidth * (1 - BAR_GAP_RATIO);
    const gap = totalBarWidth * BAR_GAP_RATIO;

    const draw = (timestamp: number) => {
      if (startTsRef.current === null) startTsRef.current = timestamp;
      const elapsed = (timestamp - startTsRef.current) / 1000; // seconds

      ctx.clearRect(0, 0, width, height);

      // Build gradient once per frame (cheap — reused across bars via fill)
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "#00F0FF");   // cyan
      grad.addColorStop(0.5, "#8B5CF6"); // purple
      grad.addColorStop(1, "#FF006E");   // pink accent at tail

      ctx.fillStyle = grad;

      const playing = isPlayingRef.current;
      const minH = height * MIN_BAR_HEIGHT_RATIO;
      const maxH = height * MAX_BAR_HEIGHT_RATIO;

      for (let i = 0; i < barCount; i++) {
        let barH: number;

        if (playing) {
          // Multiple overlapping sine waves for an organic look
          const phase1 = elapsed * PLAY_SPEED + i * 0.38;
          const phase2 = elapsed * PLAY_SPEED * 0.7 + i * 0.22;
          const phase3 = elapsed * PLAY_SPEED * 1.3 + i * 0.55;

          const raw =
            Math.sin(phase1) * 0.5 +
            Math.sin(phase2) * 0.3 +
            Math.sin(phase3) * 0.2;

          // Normalize −1…1 → 0…1
          const norm = (raw + 1) / 2;
          barH = minH + norm * (maxH - minH);
        } else {
          // Paused — gentle static ripple locked to currentTime so it doesn't
          // drift, just sits quietly
          const phase = currentTimeRef.current * 0.5 + i * 0.4;
          const raw = Math.sin(phase) * 0.15 + 0.15;
          barH = minH + raw * (maxH - minH) * 0.4;
        }

        const x = i * (barW + gap);
        const y = (height - barH) / 2;

        // Rounded rect for each bar
        const radius = Math.min(barW / 2, 2);
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, radius);
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    startTsRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // Re-run only when canvas dimensions or bar count change.
    // isPlaying / currentTime are read via refs inside draw().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, barCount]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export default Waveform;
