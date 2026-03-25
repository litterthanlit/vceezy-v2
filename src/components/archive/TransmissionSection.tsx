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
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-border">
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full animate-pulse",
            dotColor === "accent" ? "bg-accent" : "bg-error"
          )}
        />
        <span className="text-[9px] tracking-[2px] text-text-muted uppercase font-body">
          › transmission_{id} // {codename}
        </span>
        <span className="ml-auto text-[9px] tabular-nums text-accent/10">
          {date}
        </span>
      </div>
      <h2 className="font-heading text-2xl text-accent tracking-[3px]">
        {title}
      </h2>
      <p className="text-[10px] text-text-muted tracking-[2px] uppercase mb-3">
        {year}
      </p>
      {children}
    </motion.section>
  );
}
