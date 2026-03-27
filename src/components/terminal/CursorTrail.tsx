"use client";

import { useEffect, useCallback } from "react";

// CRT hacker cursor — arrow pointer shape without the stem
const CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="18" viewBox="0 0 14 18" shape-rendering="crispEdges">` +
  `<polygon points="1,0 1,16 5,13 12,13" fill="#000" stroke="#85FF89" stroke-width="1.5"/>` +
  `<polygon points="2,2 2,14 5,12 10,12" fill="#85FF89"/>` +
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
