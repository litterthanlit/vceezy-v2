"use client";

import { useEffect, useRef, useCallback } from "react";

export default function CursorTrail() {
  const crosshairRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouseRef.current = { x: e.clientX, y: e.clientY };
    // Update CSS custom properties for the background glow
    document.body.style.setProperty("--mouse-x", `${e.clientX}px`);
    document.body.style.setProperty("--mouse-y", `${e.clientY}px`);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const crosshair = crosshairRef.current;
    if (!crosshair) return;
    const cCtx = crosshair.getContext("2d");
    if (!cCtx) return;

    const resize = () => {
      crosshair.width = window.innerWidth;
      crosshair.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);

    const draw = () => {
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      cCtx.clearRect(0, 0, crosshair.width, crosshair.height);
      cCtx.strokeStyle = "rgba(133, 255, 137, 0.8)";
      cCtx.lineWidth = 1;
      cCtx.beginPath(); cCtx.moveTo(mx, my - 10); cCtx.lineTo(mx, my - 3); cCtx.stroke();
      cCtx.beginPath(); cCtx.moveTo(mx, my + 3); cCtx.lineTo(mx, my + 10); cCtx.stroke();
      cCtx.beginPath(); cCtx.moveTo(mx - 10, my); cCtx.lineTo(mx - 3, my); cCtx.stroke();
      cCtx.beginPath(); cCtx.moveTo(mx + 3, my); cCtx.lineTo(mx + 10, my); cCtx.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [handleMouseMove]);

  return (
    <canvas
      ref={crosshairRef}
      className="fixed inset-0 z-[9999] pointer-events-none hidden dark:block"
      aria-hidden="true"
    />
  );
}
