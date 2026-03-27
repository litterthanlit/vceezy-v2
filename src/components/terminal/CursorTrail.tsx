"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — arrow pointer shape without the stem
const CURSOR_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='14' height='18' viewBox='0 0 14 18' shape-rendering='crispEdges'><polygon points='1,0 1,16 5,13 12,13' fill='%23000' stroke='%2385FF89' stroke-width='1.5'/><polygon points='2,2 2,14 5,12 10,12' fill='%2385FF89'/></svg>`;

// Classic pointing hand cursor — green fill, dark outline
const HAND_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M9 1C7.9 1 7 1.9 7 3v7.6L5.7 9.3C5 8.3 3.7 8 2.7 8.7 1.7 9.3 1.4 10.7 2 11.7l4 6.3C7.3 20 9.5 22 12.2 22h2.3c3 0 5.5-2.5 5.5-5.5V9c0-1.1-.9-2-2-2s-2 .9-2 2V7c0-1.1-.9-2-2-2s-2 .9-2 2V5c0-1.1-.9-2-2-2V3c0-1.1-.9-2-2-2z' fill='%2385FF89' stroke='%23050a05' stroke-width='1.5' stroke-linejoin='round'/></svg>`;

export default function CursorTrail() {
  const handleMouseMove = useCallback((e: MouseEvent) => {
    document.body.style.setProperty("--mouse-x", `${e.clientX}px`);
    document.body.style.setProperty("--mouse-y", `${e.clientY}px`);
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);

    // Inject cursor styles for dark mode
    const style = document.createElement("style");
    style.id = "crt-cursors";
    style.textContent = `
      .dark, .dark * {
        cursor: url("data:image/svg+xml,${CURSOR_SVG}") 2 0, auto !important;
      }
      .dark a, .dark button, .dark [role="button"],
      .dark input[type="submit"], .dark input[type="button"],
      .dark label[for], .dark select, .dark summary,
      .dark [onclick], .dark .cursor-pointer {
        cursor: url("data:image/svg+xml,${HAND_SVG}") 8 0, pointer !important;
      }
      .dark input, .dark textarea, .dark [contenteditable] {
        cursor: url("data:image/svg+xml,${CURSOR_SVG}") 2 0, text !important;
      }
    `;
    document.head.appendChild(style);

    const observer = new MutationObserver(() => {});
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      observer.disconnect();
      style.remove();
    };
  }, [handleMouseMove]);

  return null;
}
