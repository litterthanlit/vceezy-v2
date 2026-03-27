"use client";

import { useRef, useCallback, useState, useEffect } from "react";
import { runThemeTransition } from "@/lib/theme-transition";
import { cn } from "@/lib/cn";

function ThemeToggleIcon({ isDark }: { isDark: boolean }) {
  return (
    <svg width="40" height="20" viewBox="0 0 276 142" fill="none" aria-hidden="true" className="theme-toggle-icon">
      {/* Pill track */}
      <path d="M70.6724 0.143322C71.0471 0.125225 71.4219 0.111543 71.7971 0.102274C80.7386 -0.111587 90.4966 0.0762298 99.5048 0.0768919L152.83 0.0821892L186.074 0.0755684C200.75 0.0711543 215.818 -0.737945 229.79 4.6183C239.086 8.18177 246.977 13.1094 254.189 20.011C267.716 33.1636 275.485 51.1392 275.792 70.0047C276.531 107.166 246.668 139.512 209.799 141.369C208.396 141.44 207.021 141.497 205.615 141.52L109.831 141.533L83.2469 141.534C73.7196 141.538 62.9116 141.965 53.6559 139.667C42.299 136.847 31.5704 131.111 22.9537 123.242C9.0302 110.697 0.777671 93.0512 0.0756146 74.323C-0.184594 68.3744 0.215102 61.5083 1.45634 55.6839C6.71415 31.0144 25.6785 10.6106 49.7541 3.19366C56.0817 1.24441 64.0559 0.423836 70.6724 0.143322Z" fill={isDark ? "#1a1a1a" : "#1F1F1F"} />
      {/* Sun circle (left) */}
      <path d="M65.0231 18.3005C93.9955 16.2557 119.126 38.1163 121.113 67.0927C123.1 96.0688 101.19 121.156 72.2094 123.085C43.3108 125.009 18.31 103.174 16.3283 74.279C14.3466 45.3841 36.1324 20.3398 65.0231 18.3005Z" fill={isDark ? "#85FF89" : "white"} />
      {/* Moon crescent (right) */}
      <path d="M214.781 41.1869C215.046 41.139 215.344 41.1608 215.617 41.1637C215.981 41.7976 213.335 44.1116 212.814 44.8203C198.228 64.6547 210.583 92.2944 236.772 92.9903C230.188 97.9844 226.75 99.639 218.286 100.648C197.246 101.164 182.7 82.128 188.507 62.1985C189.748 57.9365 191.459 54.787 194.388 51.4218C199.572 45.4577 206.902 41.7797 214.781 41.1869Z" fill={isDark ? "#85FF89" : "white"} />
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
      <ThemeToggleIcon isDark={displayTheme === "dark"} />
    </button>
  );
}
