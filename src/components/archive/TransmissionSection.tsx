"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

interface TransmissionSectionProps {
  id: string;
  codename: string;
  date: string;
  title: string;
  year: string;
  dotColor?: "accent" | "error";
  children: React.ReactNode;
}

export default function TransmissionSection({
  id,
  codename,
  date,
  title,
  year,
  dotColor = "accent",
  children,
}: TransmissionSectionProps) {
  const reducedMotion = useReducedMotion();

  const initial = reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 };

  return (
    <motion.section
      className="mb-12"
      initial={initial}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      {/* Section header — light: clean label row / dark: terminal transmission line */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
        {/* Light mode: subtle accent dot. Dark mode: same dot, pulsing */}
        <span
          className={cn(
            "w-2 h-2 rounded-full shrink-0",
            "dark:animate-pulse dark:w-1.5 dark:h-1.5",
            dotColor === "accent" ? "bg-accent/20 dark:bg-accent" : "bg-error/20 dark:bg-error"
          )}
        />

        {/* Light mode: clean year label only */}
        <span className="text-xs font-medium text-text-muted tracking-wide dark:hidden">
          {year}
        </span>

        {/* Dark mode: full terminal string */}
        <span className="hidden dark:inline text-[9px] tracking-[2px] text-text-muted uppercase font-body">
          › transmission_{id} // {codename}
        </span>

        {/* Date — subtle in light, barely-there in dark */}
        <span className="ml-auto text-xs tabular-nums text-text-muted/50 dark:text-[9px] dark:text-accent/10">
          {date}
        </span>
      </div>

      {/* Title — light: large clean heading / dark: tracked terminal heading */}
      <h2 className="font-heading text-2xl sm:text-3xl text-accent tracking-normal dark:tracking-[3px] dark:text-2xl mb-1">
        {title}
      </h2>

      {/* Subtitle — light: hidden (year shown in header) / dark: shown below title */}
      <p className="hidden dark:block text-[10px] text-text-muted tracking-[2px] uppercase mb-3">
        {year}
      </p>

      {/* Light mode spacing between title and content */}
      <div className="mb-4 dark:hidden" />

      {children}
    </motion.section>
  );
}
