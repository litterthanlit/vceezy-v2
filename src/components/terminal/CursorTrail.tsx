"use client";

import { useEffect, useCallback } from "react";

// Green arrow cursor without stem — just the arrowhead
const CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="20" viewBox="0 0 16 20"><polygon points="1,1 1,17 6,13 13,13" fill="%2385FF89"/></svg>`;

export default function CursorTrail() {
  const handleMouseMove = useCallback((e: MouseEvent) => {
    document.body.style.setProperty("--mouse-x", `${e.clientX}px`);
    document.body.style.setProperty("--mouse-y", `${e.clientY}px`);
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);

    // Apply custom cursor in dark mode
    const applyDarkCursor = () => {
      if (document.documentElement.classList.contains("dark")) {
        document.body.style.cursor = `url("data:image/svg+xml,${CURSOR_SVG}") 1 1, auto`;
      } else {
        document.body.style.cursor = "";
      }
    };

    applyDarkCursor();

    // Watch for theme changes
    const observer = new MutationObserver(applyDarkCursor);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      observer.disconnect();
      document.body.style.cursor = "";
    };
  }, [handleMouseMove]);

  return null;
}
