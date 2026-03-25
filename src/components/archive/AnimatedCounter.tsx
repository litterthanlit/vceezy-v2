"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion, useSpring, useTransform } from "framer-motion";

interface AnimatedCounterProps {
  value: string;
}

export default function AnimatedCounter({ value }: AnimatedCounterProps) {
  const numericValue = parseInt(value.replace(/,/g, ""), 10);
  const isNumeric = !isNaN(numericValue);

  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const reducedMotion = useReducedMotion();
  const spring = useSpring(0, { duration: 600 });
  const display = useTransform(spring, (v) => Math.round(v).toLocaleString());
  const [displayValue, setDisplayValue] = useState("0");

  useEffect(() => {
    if (isInView && !reducedMotion && isNumeric) {
      spring.set(numericValue);
    }
  }, [isInView, reducedMotion, spring, numericValue, isNumeric]);

  useEffect(() => {
    return display.on("change", (v) => setDisplayValue(v));
  }, [display]);

  if (!isNumeric || reducedMotion) {
    return <span className="tabular-nums">{value}</span>;
  }

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
    </span>
  );
}
