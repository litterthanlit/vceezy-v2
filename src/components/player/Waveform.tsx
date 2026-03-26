"use client";

import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

interface WaveformProps {
  isPlaying: boolean;
  className?: string;
}

const BAR_HEIGHTS = [
  18, 24, 14, 30, 22, 36, 16, 28, 40, 20,
  32, 14, 26, 38, 18, 34, 22, 16, 30, 24,
  36, 20, 28, 14, 32, 40, 18, 26, 34, 22,
];

export default function Waveform({ isPlaying, className }: WaveformProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <style>{`
        @keyframes wave-bar {
          0%, 100% { transform: scaleY(0.25); }
          50% { transform: scaleY(1); }
        }
      `}</style>
      <div
        className={cn("flex items-end justify-center gap-[3px]", className)}
        aria-hidden="true"
      >
        {BAR_HEIGHTS.map((height, i) => {
          const delay = (i / BAR_HEIGHTS.length) * 1.4;

          const style: React.CSSProperties = {
            height: `${height}px`,
            width: "2px",
          };

          if (reduceMotion) {
            // Static bars at varying heights, no animation
            style.transform = `scaleY(${height / 40})`;
          } else if (isPlaying) {
            style.animation = `wave-bar 1.4s ease-out infinite`;
            style.animationDelay = `${delay}s`;
          } else {
            style.transform = "scaleY(0.2)";
            style.transition = "transform 0.3s ease";
          }

          return (
            <div
              key={i}
              className="bg-text-primary/20 dark:bg-accent opacity-100 dark:opacity-25"
              style={style}
            />
          );
        })}
      </div>
    </>
  );
}
