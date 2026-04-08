"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";

const GLITCH_POOL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ#!*@:"/;.+-=';

export default function GlitchText({ text, className, delay = 0, duration = 10 }: { text: string; className?: string; delay?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [display, setDisplay] = useState(() =>
    text.split("").map((c) => c === " " ? " " : GLITCH_POOL[Math.floor(Math.random() * GLITCH_POOL.length)]).join("")
  );
  const revealed = useRef<boolean[]>(new Array(text.length).fill(false));

  useEffect(() => {
    if (!isInView) return;

    const chars = text.split("");
    let revealCount = 0;
    let delayTimer: ReturnType<typeof setTimeout>;
    let scrambleInterval: ReturnType<typeof setInterval>;
    let revealTimeout: ReturnType<typeof setTimeout>;

    const scheduleReveal = () => {
      const nonSpaceCount = chars.filter((c) => c !== " ").length;
      const avgInterval = (duration * 1000) / Math.max(nonSpaceCount, 1);
      const wait = avgInterval * 0.5 + Math.random() * avgInterval;
      revealTimeout = setTimeout(() => {
        const unrevealed = chars.map((_, i) => i).filter((i) => !revealed.current[i] && chars[i] !== " ");
        if (unrevealed.length === 0) {
          revealCount = chars.length;
          clearInterval(scrambleInterval);
          setDisplay(text);
          return;
        }
        const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
        revealed.current[idx] = true;
        revealCount++;

        if (revealCount >= chars.filter((c) => c !== " ").length) {
          clearInterval(scrambleInterval);
          setDisplay(text);
        } else {
          scheduleReveal();
        }
      }, wait);
    };

    delayTimer = setTimeout(() => {
      scrambleInterval = setInterval(() => {
        setDisplay(
          chars.map((c, i) => {
            if (revealed.current[i]) return c;
            if (c === " ") return " ";
            if (Math.random() < 0.3) return display[i] ?? GLITCH_POOL[0];
            return GLITCH_POOL[Math.floor(Math.random() * GLITCH_POOL.length)];
          }).join("")
        );
      }, 80);
      scheduleReveal();
    }, delay);

    return () => {
      clearTimeout(delayTimer);
      clearInterval(scrambleInterval);
      clearTimeout(revealTimeout);
    };
  }, [isInView]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0.3, filter: "blur(3px)" }}
      animate={isInView ? { opacity: 1, filter: "blur(0px)" } : {}}
      transition={{ type: "spring", stiffness: 40, damping: 20, delay: delay / 1000 }}
    >
      {display.split("").map((char, i) => (
        <motion.span
          key={i}
          animate={revealed.current?.[i]
            ? { opacity: 1, y: 0 }
            : { opacity: [0.4, 0.9, 0.5], y: [0, -1, 1, 0] }
          }
          transition={revealed.current?.[i]
            ? { type: "spring", stiffness: 300, damping: 20 }
            : { duration: 0.8, repeat: Infinity, repeatType: "mirror" as const }
          }
          style={{ display: "inline-block", minWidth: char === " " ? "0.25em" : undefined }}
        >
          {char}
        </motion.span>
      ))}
    </motion.span>
  );
}
