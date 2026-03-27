"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/cn";

interface TerminalWindowProps {
  title: string;
  children: React.ReactNode;
  onClose?: () => void;
  variant?: "primary" | "inner";
  className?: string;
}

function useUptime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TerminalWindow({
  title,
  children,
  onClose,
  variant = "primary",
  className,
}: TerminalWindowProps) {
  const isPrimary = variant === "primary";
  const uptime = useUptime();

  return (
    <div
      className={cn(
        "border flex flex-col",
        isPrimary
          ? "border-accent/25 bg-bg/80 backdrop-blur-sm shadow-[0_0_40px_rgba(133,255,137,0.03)]"
          : "border-accent/15 bg-accent/[0.02]",
        className
      )}
    >
      {/* Title bar */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-2 border-b select-none",
          isPrimary
            ? "bg-accent/[0.06] border-accent/25"
            : "bg-accent/[0.04] border-accent/15"
        )}
      >
        {/* Window controls — close / minimize / maximize */}
        <div className="flex gap-1.5">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="group w-2.5 h-2.5 border border-error/60 bg-error/30 hover:bg-error/60 transition-colors cursor-pointer relative"
              aria-label="Close window"
            >
              <span className="absolute inset-0 flex items-center justify-center text-[6px] text-error opacity-0 group-hover:opacity-100 transition-opacity leading-none">
                ×
              </span>
            </button>
          ) : (
            <div className="w-2.5 h-2.5 border border-accent/30" />
          )}
          <div className="w-2.5 h-2.5 border border-accent/20 hover:border-accent/40 transition-colors" />
          <div className="w-2.5 h-2.5 border border-accent/20 hover:border-accent/40 transition-colors" />
        </div>

        {/* Separator */}
        <div className="w-px h-3 bg-accent/15" />

        {/* Title */}
        <span
          className={cn(
            "font-mono text-xs tracking-wide truncate",
            isPrimary ? "text-accent/70" : "text-accent/50"
          )}
        >
          {title}
        </span>

        {/* Right-side status indicators */}
        <div className="ml-auto flex items-center gap-3 shrink-0">
          {isPrimary && (
            <>
              {/* Connection indicator */}
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-accent/30 hidden sm:flex">
                <span className="w-1.5 h-1.5 bg-accent/60 animate-pulse" />
                HEDERA
              </span>
              <div className="w-px h-3 bg-accent/10 hidden sm:block" />
              {/* PID */}
              <span className="font-mono text-[10px] text-accent/20 hidden md:block">
                PID 8589
              </span>
              <div className="w-px h-3 bg-accent/10 hidden md:block" />
            </>
          )}
          <span className="font-mono text-[10px] text-accent/20 hidden sm:block">
            ■
          </span>
        </div>
      </div>

      {/* Content */}
      <div className={cn("p-4 sm:p-6 flex-1", isPrimary && "p-5 sm:p-8")}>
        {children}
      </div>

      {/* Status bar — bottom of window */}
      {isPrimary && (
        <div className="flex items-center justify-between px-4 py-1.5 border-t border-accent/15 bg-accent/[0.03] select-none">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] text-accent/30">
              SIGNAL: LOCKED
            </span>
            <span className="font-mono text-[10px] text-accent/20 hidden sm:block">
              FREQ: 85FF89
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] text-accent/20 hidden sm:block">
              SESSION {uptime}
            </span>
            {/* Resize handle */}
            <span className="font-mono text-[10px] text-accent/15 leading-none">
              ⋮⋮
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
