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
    <svg width="20" height="20" viewBox="0 0 131 131" fill="none" aria-hidden="true" className="theme-toggle-icon">
      <circle cx="65.5" cy="65.5" r="65.5" fill="#131313" />
      <path d="M68.5601 36.0306C68.8249 35.9827 69.1229 36.0046 69.3966 36.0075C69.7607 36.6413 67.1145 38.9554 66.5937 39.6641C52.0074 59.4984 64.3623 87.1382 90.551 87.8341C83.9674 92.8281 80.5288 94.4827 72.0649 95.4914C51.0252 96.0074 36.4796 76.9717 42.2858 57.0422C43.5275 52.7802 45.2386 49.6308 48.1671 46.2655C53.3515 40.3015 60.681 36.6234 68.5601 36.0306Z" fill="#F7F6F6" />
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
        "theme-toggle-btn",
        "p-2 rounded-full",
        "text-text-muted hover:text-text-primary",
        "transition-colors duration-150",
        "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
        glitching && "glitching"
      )}
    >
      {displayTheme === "light" ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
