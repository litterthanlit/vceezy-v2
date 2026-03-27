"use client";

import { useEffect, useRef, useCallback } from "react";

export default function CursorTrail() {
  const glowRef = useRef<HTMLCanvasElement>(null);
  const crosshairRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const glow = glowRef.current;
    const crosshair = crosshairRef.current;
    if (!glow || !crosshair) return;
    const gCtx = glow.getContext("2d");
    const cCtx = crosshair.getContext("2d");
    if (!gCtx || !cCtx) return;

    const resize = () => {
      glow.width = window.innerWidth;
      glow.height = window.innerHeight;
      crosshair.width = window.innerWidth;
      crosshair.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);

    const draw = () => {
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const w = glow.width;
      const h = glow.height;

      gCtx.clearRect(0, 0, w, h);

      // --- Bloom layer (outer diffuse glow) ---
      const bloom = gCtx.createRadialGradient(mx, my, 0, mx, my, 700);
      bloom.addColorStop(0, "rgba(0, 255, 0, 0.04)");
      bloom.addColorStop(0.3, "rgba(0, 255, 0, 0.02)");
      bloom.addColorStop(1, "rgba(0, 255, 0, 0)");
      gCtx.beginPath();
      gCtx.arc(mx, my, 700, 0, Math.PI * 2);
      gCtx.fillStyle = bloom;
      gCtx.fill();

      // --- Inner glow (brighter, tighter) ---
      const g = gCtx.createRadialGradient(mx, my, 0, mx, my, 500);
      g.addColorStop(0, "rgba(0, 255, 0, 0.09)");
      g.addColorStop(0.3, "rgba(0, 255, 0, 0.05)");
      g.addColorStop(0.7, "rgba(0, 255, 0, 0.02)");
      g.addColorStop(1, "rgba(0, 255, 0, 0)");
      gCtx.beginPath();
      gCtx.arc(mx, my, 500, 0, Math.PI * 2);
      gCtx.fillStyle = g;
      gCtx.fill();

      // --- CRT scanlines (drawn ON TOP of glow — lines cut through it) ---
      gCtx.fillStyle = "rgba(0, 0, 0, 0.18)";
      for (let y = 0; y < h; y += 6) {
        gCtx.fillRect(0, y, w, 2);
      }

      // --- Crosshair layer (separate canvas, on top of everything) ---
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
    <>
      {/* Glow + scanlines on one canvas — scanlines cut through the glow */}
      <canvas
        ref={glowRef}
        className="fixed inset-0 pointer-events-none hidden dark:block"
        style={{ zIndex: 2 }}
        aria-hidden="true"
      />
      {/* Crosshair: on top of everything */}
      <canvas
        ref={crosshairRef}
        className="fixed inset-0 z-[9999] pointer-events-none hidden dark:block"
        aria-hidden="true"
      />
    </>
  );
}
