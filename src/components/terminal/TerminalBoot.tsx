"use client";

import { useState, useEffect } from "react";

type BootLineType = "progress" | "glitch" | "prompt" | "blank" | "text";

interface BootLine {
  text: string;
  delay: number;
  type: BootLineType;
}

const BOOT_LINES: BootLine[] = [
  { text: "vceezy v2.0.0", delay: 0, type: "text" },
  { text: "connecting to hedera_mainnet...", delay: 400, type: "text" },
  { text: "████████████████████████ 100%", delay: 1000, type: "progress" },
  { text: "signal locked // frequency: 85FF89", delay: 1400, type: "text" },
  { text: "decrypting vercury... ready", delay: 2000, type: "glitch" },
  { text: "vercury loaded. 8 transmissions found.", delay: 2800, type: "text" },
  { text: "", delay: 3200, type: "blank" },
  { text: "vceezy@vercury:~$ npm run", delay: 3200, type: "prompt" },
];

interface TerminalBootProps {
  onComplete: () => void;
}

export default function TerminalBoot({ onComplete }: TerminalBootProps) {
  const [visibleLines, setVisibleLines] = useState(0);
  const [glitchText, setGlitchText] = useState("▓▒░█▓▒░█▓▒░▓▒░█▓▒░");

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let glitchInterval: ReturnType<typeof setInterval> | undefined;

    // Schedule each line
    BOOT_LINES.forEach((_, i) => {
      timers.push(
        setTimeout(() => setVisibleLines(i + 1), BOOT_LINES[i].delay)
      );
    });

    // Glitch scramble for "decrypting" line
    const glitchPool = "▓▒░█";
    timers.push(
      setTimeout(() => {
        let count = 0;
        glitchInterval = setInterval(() => {
          count++;
          if (count > 8) {
            clearInterval(glitchInterval);
            glitchInterval = undefined;
            setGlitchText("ready");
            return;
          }
          setGlitchText(
            Array.from({ length: 20 }, () =>
              glitchPool[Math.floor(Math.random() * glitchPool.length)]
            ).join("")
          );
        }, 80);
      }, 2000)
    );

    // Boot complete
    timers.push(setTimeout(onComplete, 4000));

    return () => {
      timers.forEach(clearTimeout);
      if (glitchInterval) clearInterval(glitchInterval);
    };
  }, [onComplete]);

  return (
    <div className="font-body text-xs sm:text-sm text-text-secondary space-y-1 mb-6">
      {/* CRT Logo — appears immediately with scanline overlay */}
      <div className="mb-4 relative w-full max-w-[280px] sm:max-w-[360px]">
        <img
          src="/images/vceezy-logo-vector.svg"
          alt="VCEEZY"
          className="w-full h-auto brightness-110"
        />
        {/* CRT scanline overlay on top of logo */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(5,10,5,0.4) 2px, rgba(5,10,5,0.4) 4px)",
            mixBlendMode: "multiply",
          }}
        />
      </div>
      {BOOT_LINES.slice(0, visibleLines).map((line, i) => (
        <div key={i} className="font-mono break-all sm:break-normal">
          {line.type === "glitch" ? (
            <span>
              decrypting vercury... <span className="text-accent">{glitchText}</span>
            </span>
          ) : line.type === "progress" ? (
            <span className="text-accent">{line.text}</span>
          ) : line.type === "prompt" ? (
            <span className="text-accent">{line.text}</span>
          ) : line.type === "blank" ? (
            <br />
          ) : (
            <span>{line.text}</span>
          )}
        </div>
      ))}
    </div>
  );
}
