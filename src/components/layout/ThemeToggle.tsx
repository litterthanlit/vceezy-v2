"use client";

import { useRef, useCallback, useState, useEffect } from "react";
import { runThemeTransition } from "@/lib/theme-transition";
import { cn } from "@/lib/cn";

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="theme-toggle-icon">
      <path d="M8 1v1m0 12v1m7-7h-1M2 8H1m12.07-4.07-.71.71M3.64 12.36l-.71.71m10.14 0-.71-.71M3.64 3.64l-.71-.71" />
      <circle cx="8" cy="8" r="3" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="19" viewBox="0 0 50 60" fill="none" aria-hidden="true" className="theme-toggle-icon">
      <path d="M27.5601 0.0306236C27.8249 -0.017269 28.1229 0.00458497 28.3966 0.00745411C28.7607 0.641313 26.1145 2.95538 25.5937 3.66406C11.0074 23.4984 23.3623 51.1382 49.551 51.8341C42.9674 56.8281 39.5288 58.4827 31.0649 59.4914C10.0252 60.0074 -4.52042 40.9717 1.28584 21.0422C2.52751 16.7802 4.23863 13.6308 7.16714 10.2655C12.3515 4.30146 19.681 0.623432 27.5601 0.0306236Z" fill="currentColor" />
    </svg>
  );
}

/**
 * Read the actual theme from the DOM — single source of truth.
 * Never rely on React state for this.
 */
function getCurrentTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export default function ThemeToggle() {
  const [displayTheme, setDisplayTheme] = useState<"light" | "dark">("light");
  const lockedRef = useRef(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [glitching, setGlitching] = useState(false);

  // Sync display with DOM on mount and after transitions
  useEffect(() => {
    setDisplayTheme(getCurrentTheme());

    // Watch for class changes on <html> to stay in sync
    const observer = new MutationObserver(() => {
      setDisplayTheme(getCurrentTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const handleClick = useCallback(() => {
    if (lockedRef.current) return;
    lockedRef.current = true;

    setGlitching(true);

    setTimeout(() => {
      setGlitching(false);
      // Always read current theme from DOM, never from state
      const current = getCurrentTheme();
      const toTheme = current === "light" ? "dark" : "light";
      runThemeTransition(toTheme);

      // Unlock after transition
      setTimeout(() => {
        lockedRef.current = false;
      }, 1500);
    }, 100);
  }, []);

  return (
    <button
      type="button"
      ref={btnRef}
      aria-label={`Switch to ${displayTheme === "light" ? "dark" : "light"} mode`}
      onClick={handleClick}
      className={cn(
        "theme-toggle-btn group/toggle",
        "w-8 h-8 rounded-full flex items-center justify-center",
        "transition-all duration-300 ease-out cursor-pointer",
        displayTheme === "light"
          ? [
              "text-text-muted",
              "border border-transparent",
              "hover:text-text-primary",
              "hover:bg-black/[0.04]",
              "hover:border-black/[0.08]",
              "hover:rotate-[-12deg]",
              "active:scale-95",
            ]
          : [
              "text-accent/50",
              "border border-accent/0",
              "hover:text-accent",
              "hover:bg-accent/[0.06]",
              "hover:border-accent/15",
              "hover:rotate-12",
              "active:scale-95",
            ],
        "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
        glitching && "glitching"
      )}
    >
      {displayTheme === "light" ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
