"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — arrow pointer shape without the stem
const CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="18" viewBox="0 0 14 18" shape-rendering="crispEdges">` +
  `<polygon points="1,0 1,16 5,13 12,13" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<polygon points="2,2 2,14 5,12 10,12" fill="#85FF89"/>` +
  `</svg>`
);

// CRT hacker hand cursor — pointing finger, blocky style
const HAND_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="20" viewBox="0 0 18 20" shape-rendering="crispEdges">` +
  `<rect x="6" y="0" width="4" height="10" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<rect x="7" y="1" width="2" height="8" fill="#85FF89"/>` +
  `<rect x="2" y="8" width="14" height="4" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<rect x="3" y="9" width="12" height="2" fill="#85FF89"/>` +
  `<rect x="2" y="12" width="14" height="6" rx="1" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<rect x="3" y="13" width="12" height="4" fill="#85FF89"/>` +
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
