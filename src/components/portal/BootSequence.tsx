"use client";

import { useEffect, useState } from "react";

export type Phase =
  | "blank"
  | "status"
  | "logo"
  | "subtitle"
  | "panels"
  | "enter"
  | "complete";

interface BootSequenceProps {
  children: (phase: Phase) => React.ReactNode;
}

export default function BootSequence({ children }: BootSequenceProps) {
  const [phase, setPhase] = useState<Phase>("blank");

  useEffect(() => {
    // Skip if already booted this session
    if (sessionStorage.getItem("vceezy_booted")) {
      setPhase("complete");
      return;
    }

    // Skip if user prefers reduced motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("complete");
      return;
    }

    const timeouts: ReturnType<typeof setTimeout>[] = [];

    let elapsed = 0;

    const schedule = (delay: number, nextPhase: Phase) => {
      elapsed += delay;
      timeouts.push(
        setTimeout(() => {
          setPhase(nextPhase);
          if (nextPhase === "complete") {
            sessionStorage.setItem("vceezy_booted", "1");
          }
        }, elapsed)
      );
    };

    // Phase sequence with cumulative delays
    schedule(300, "status");
    schedule(800, "logo");
    schedule(500, "subtitle");
    schedule(400, "panels");
    schedule(500, "enter");
    schedule(300, "complete");

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, []);

  return <>{children(phase)}</>;
}
