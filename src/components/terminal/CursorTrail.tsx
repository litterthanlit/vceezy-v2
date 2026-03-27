"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — blocky green arrow with glow, no anti-aliasing
const CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="24" viewBox="0 0 20 24" shape-rendering="crispEdges">` +
  `<polygon points="2,0 2,20 7,16 12,22 15,20 10,14 16,14" fill="#000" stroke="#85FF89" stroke-width="2"/>` +
  `<polygon points="3,2 3,18 7,15 12,20 13,19 9,13 15,13" fill="#85FF89" fill-opacity="0.9"/>` +
  `</svg>`
);

export default function CursorTrail() {
  const handleMouseMove = useCallback((e: MouseEvent) => {
    document.body.style.setProperty("--mouse-x", `${e.clientX}px`);
    document.body.style.setProperty("--mouse-y", `${e.clientY}px`);
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);

    const applyDarkCursor = () => {
      if (document.documentElement.classList.contains("dark")) {
        document.body.style.cursor = `url("data:image/svg+xml,${CURSOR_SVG}") 2 0, auto`;
      } else {
        document.body.style.cursor = "";
      }
    };

    applyDarkCursor();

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
