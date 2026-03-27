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

const PROGRESS_TOTAL = 24; // number of █ blocks
const PROGRESS_DURATION = 350; // ms to fill the bar

export default function TerminalBoot({ onComplete }: TerminalBootProps) {
  const [visibleLines, setVisibleLines] = useState(0);
  const [glitchText, setGlitchText] = useState("▓▒░█▓▒░█▓▒░▓▒░█▓▒░");
  const [progressBlocks, setProgressBlocks] = useState(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let glitchInterval: ReturnType<typeof setInterval> | undefined;

    // Schedule each line
    BOOT_LINES.forEach((_, i) => {
      timers.push(
        setTimeout(() => setVisibleLines(i + 1), BOOT_LINES[i].delay)
      );
    });

    // Animate progress bar from 0 to full
    let progressInterval: ReturnType<typeof setInterval> | undefined;
    timers.push(
      setTimeout(() => {
        let blocks = 0;
        const step = PROGRESS_DURATION / PROGRESS_TOTAL;
        progressInterval = setInterval(() => {
          blocks++;
          setProgressBlocks(blocks);
          if (blocks >= PROGRESS_TOTAL) {
            clearInterval(progressInterval);
            progressInterval = undefined;
          }
        }, step);
      }, 1000) // start when the progress line appears
    );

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
      }, 2000)
    );

    // Boot complete
    timers.push(setTimeout(onComplete, 4000));

    return () => {
      timers.forEach(clearTimeout);
      if (glitchInterval) clearInterval(glitchInterval);
      if (progressInterval) clearInterval(progressInterval);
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
            <span className="text-accent">
              {"█".repeat(progressBlocks)}
              {"░".repeat(PROGRESS_TOTAL - progressBlocks)}
              {" "}
              {Math.round((progressBlocks / PROGRESS_TOTAL) * 100)}%
            </span>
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
