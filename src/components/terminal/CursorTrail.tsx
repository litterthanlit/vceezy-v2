"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — arrow pointer shape without the stem
const CURSOR_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='14' height='18' viewBox='0 0 14 18' shape-rendering='crispEdges'><polygon points='1,0 1,16 5,13 12,13' fill='%23000' stroke='%2385FF89' stroke-width='1.5'/><polygon points='2,2 2,14 5,12 10,12' fill='%2385FF89'/></svg>`;

// Pixel-art pointing hand cursor with CRT scanlines fill
const HAND_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='24' viewBox='0 0 22 24' shape-rendering='crispEdges'><defs><pattern id='scanlines2' x='0' y='0' width='1' height='2' patternUnits='userSpaceOnUse'><rect width='1' height='1' fill='%2385FF89'/><rect y='1' width='1' height='1' fill='%23050a05'/></pattern></defs><path d='M 11 0 L 13 0 V 10 H 22 V 14 L 16 20 H 6 V 16 H 10 V 10 H 11 Z' fill='url(%23scanlines2)' stroke='%23050a05' stroke-width='1'/></svg>`;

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
