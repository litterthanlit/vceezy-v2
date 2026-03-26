"use client";

import AnimatedCounter from "./AnimatedCounter";

interface StatChipProps {
  value: string;
  label: string;
}

export default function StatChip({ value, label }: StatChipProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-2 mr-2 mb-2",
        // Light: full pill, soft neutral fill
        "rounded-full bg-[#F4F4F5] px-4 py-2",
        // Dark: sharp bordered chip
        "dark:rounded-none dark:bg-transparent dark:border dark:border-border-active dark:px-3.5 dark:py-1.5",
      ].join(" ")}
    >
      <span
        className={[
          "font-heading text-lg font-bold text-text-primary",
          "dark:text-accent dark:font-normal",
        ].join(" ")}
      >
        <AnimatedCounter value={value} />
      </span>
      <span
        className={[
          "text-sm text-text-secondary",
          "dark:text-[9px] dark:text-text-muted dark:uppercase dark:tracking-[1px]",
        ].join(" ")}
      >
        {label}
      </span>
    </span>
  );
}
