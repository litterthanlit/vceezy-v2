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
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="theme-toggle-icon">
      <path d="M14 9.35A6 6 0 116.65 2 4.5 4.5 0 0014 9.35z" />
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
      {displayTheme === "light" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
