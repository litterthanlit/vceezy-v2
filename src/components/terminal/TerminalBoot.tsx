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
  { text: "initializing system...", delay: 80, type: "text" },
  { text: "loading kernel modules...", delay: 160, type: "text" },
  { text: "connecting to hedera_mainnet...", delay: 280, type: "text" },
  { text: "████████████████████████ 100%", delay: 500, type: "progress" },
  { text: "signal locked // frequency: 85FF89", delay: 620, type: "text" },
  { text: "mounting /vercury/archive...", delay: 700, type: "text" },
  { text: "loading vercury modules...", delay: 800, type: "text" },
  { text: "resolving dependencies...", delay: 900, type: "text" },
  { text: "decrypting vercury... ready", delay: 1100, type: "glitch" },
  { text: "scanning transmissions...", delay: 2000, type: "text" },
  { text: "indexing crew manifest...", delay: 2100, type: "text" },
  { text: "vercury loaded. 8 transmissions found.", delay: 2300, type: "text" },
  { text: "", delay: 2600, type: "blank" },
  { text: "vceezy@vercury:~$ npm run", delay: 2600, type: "prompt" },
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
          if (count > 10) {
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
      }, 1100)
    );

    // Boot complete
    timers.push(setTimeout(onComplete, 3200));

    return () => {
      timers.forEach(clearTimeout);
      if (glitchInterval) clearInterval(glitchInterval);
    };
  }, [onComplete]);

  return (
    <div className="font-body text-xs sm:text-sm text-text-secondary space-y-1 mb-6">
      {/* Logo is now rendered by DarkTerminal above the boot/prompt */}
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
