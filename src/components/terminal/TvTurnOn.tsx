"use client";

import { useEffect, useState } from "react";

interface TvTurnOnProps {
  onComplete: () => void;
}

export default function TvTurnOn({ onComplete }: TvTurnOnProps) {
  const [stage, setStage] = useState<"flash" | "line" | "expand" | "done">("flash");

  useEffect(() => {
    // Flash → bright white flash
    const t1 = setTimeout(() => setStage("line"), 150);
    // Line → thin horizontal green line
    const t2 = setTimeout(() => setStage("expand"), 600);
    // Expand → line expands to fill screen
    const t3 = setTimeout(() => setStage("done"), 1100);
    // Done → remove overlay
    const t4 = setTimeout(onComplete, 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  if (stage === "done") return null;

  return (
    <div className="fixed inset-0 z-[99998] pointer-events-none flex items-center justify-center bg-[#050a05]">
      {/* Initial bright flash */}
      {stage === "flash" && (
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(circle, rgba(133,255,137,0.15) 0%, transparent 60%)",
          }}
        />
      )}

      {/* Horizontal scan line */}
      {stage === "line" && (
        <div
          className="w-full absolute"
          style={{
            height: "2px",
            background: "linear-gradient(90deg, transparent 0%, #85FF89 20%, #85FF89 80%, transparent 100%)",
            boxShadow: "0 0 20px 4px rgba(133,255,137,0.4), 0 0 60px 10px rgba(133,255,137,0.15)",
            animation: "tv-line-glow 0.4s ease-out",
          }}
        />
      )}

      {/* Expanding from line to full screen */}
      {stage === "expand" && (
        <div
          className="w-full absolute"
          style={{
            background: "#050a05",
            animation: "tv-expand 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        />
      )}

      <style>{`
        @keyframes tv-line-glow {
          0% { opacity: 0; transform: scaleX(0); }
          50% { opacity: 1; transform: scaleX(0.6); }
          100% { opacity: 1; transform: scaleX(1); }
        }
        @keyframes tv-expand {
          0% { height: 2px; opacity: 1; }
          100% { height: 100vh; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
