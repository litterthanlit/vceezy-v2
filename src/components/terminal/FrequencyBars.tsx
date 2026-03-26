"use client";

import { useReducedMotion } from "framer-motion";

const BAR_COUNT = 48;

const BARS = Array.from({ length: BAR_COUNT }, (_, i) => ({
  height: 20 + ((i * 7 + 13) % 41),
  duration: 0.8 + ((i * 11 + 3) % 17) / 10,
  delay: ((i * 5 + 7) % BAR_COUNT) / BAR_COUNT * 2,
}));

export default function FrequencyBars() {
  const reducedMotion = useReducedMotion();

  return (
    <>
      <style>{`
        @keyframes freq-pulse {
          0%, 100% { transform: scaleY(0.15); }
          50% { transform: scaleY(1); }
        }
      `}</style>
      <div
        className="fixed bottom-0 left-0 right-0 h-[60px] flex items-end justify-around px-2 pointer-events-none"
        style={{ zIndex: -1 }}
        aria-hidden="true"
      >
        {BARS.map((bar, i) => (
          <div
            key={i}
            className="w-[2px] bg-accent origin-bottom"
            style={{
              height: `${bar.height}px`,
              opacity: 0.15,
              transform: reducedMotion ? `scaleY(${bar.height / 60})` : undefined,
              animation: reducedMotion
                ? undefined
                : `freq-pulse ${bar.duration}s ease-in-out ${bar.delay}s infinite alternate`,
            }}
          />
        ))}
      </div>
    </>
  );
}
