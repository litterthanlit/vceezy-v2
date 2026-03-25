"use client";

import AnimatedCounter from "./AnimatedCounter";

interface StatChipProps {
  value: string;
  label: string;
}

export default function StatChip({ value, label }: StatChipProps) {
  return (
    <span className="inline-flex items-center gap-2 border border-border-active px-3.5 py-1.5 mr-2 mb-2">
      <span className="font-heading text-xl text-accent">
        <AnimatedCounter value={value} />
      </span>
      <span className="text-[9px] text-text-muted uppercase tracking-[1px]">
        {label}
      </span>
    </span>
  );
}
