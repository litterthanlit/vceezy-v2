"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — blocky green arrowhead, no stem, no anti-aliasing
const CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="20" viewBox="0 0 16 20" shape-rendering="crispEdges">` +
  `<polygon points="2,0 2,18 14,9" fill="#000" stroke="#85FF89" stroke-width="2"/>` +
  `<polygon points="3,2 3,16 12,9" fill="#85FF89" fill-opacity="0.9"/>` +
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
