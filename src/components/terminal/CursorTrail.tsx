"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — arrow pointer shape without the stem
const CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="18" viewBox="0 0 14 18" shape-rendering="crispEdges">` +
  `<polygon points="1,0 1,16 5,13 12,13" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<polygon points="2,2 2,14 5,12 10,12" fill="#85FF89"/>` +
  `</svg>`
);

// Standard hand/pointer cursor in theme green
const HAND_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24">` +
  `<path d="M7 4.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V11h1V3.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V11h1V5.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V13h1V9.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5v7c0 3-2.5 5.5-5.5 5.5h-1c-2.3 0-4.3-1.4-5.1-3.4L5.6 13c-.3-.7 0-1.5.7-1.8.7-.3 1.5 0 1.8.7l1 2.1V4.5z" fill="%2385FF89" stroke="%23050a05" stroke-width="1"/>` +
  `</svg>`
);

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
