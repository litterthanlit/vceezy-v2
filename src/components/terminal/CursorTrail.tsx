"use client";

import { useEffect, useRef, useCallback } from "react";

const MAX_POINTS = 8;
const POINT_LIFETIME = 2000;
const MIN_DISTANCE = 40;

export default function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<{ x: number; y: number; age: number }[]>([]);
  const rafRef = useRef<number>(0);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const mouseRef = useRef({ x: 0, y: 0 });
  const smoothRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouseRef.current = { x: e.clientX, y: e.clientY };

    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    if (dx * dx + dy * dy < MIN_DISTANCE * MIN_DISTANCE) return;

    lastPosRef.current = { x: e.clientX, y: e.clientY };

    const points = pointsRef.current;
    points.push({ x: e.clientX, y: e.clientY, age: 0 });
    if (points.length > MAX_POINTS) points.shift();
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const points = pointsRef.current;
      // Lerp the glow position toward the cursor — creates drag/lag
      const lerp = 0.04;
      smoothRef.current.x += (mouseRef.current.x - smoothRef.current.x) * lerp;
      smoothRef.current.y += (mouseRef.current.y - smoothRef.current.y) * lerp;
      const mx = smoothRef.current.x;
      const my = smoothRef.current.y;

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += dt;
        if (points[i].age > POINT_LIFETIME) points.splice(i, 1);
      }

      // Draw custom crosshair at actual mouse position
      const cx = mouseRef.current.x;
      const cy = mouseRef.current.y;
      ctx.strokeStyle = "rgba(133, 255, 137, 0.8)";
      ctx.lineWidth = 1;
      // Top
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy - 3); ctx.stroke();
      // Bottom
      ctx.beginPath(); ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy + 10); ctx.stroke();
      // Left
      ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 3, cy); ctx.stroke();
      // Right
      ctx.beginPath(); ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 10, cy); ctx.stroke();

      // Trail wash
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const fadeIn = Math.min(1, p.age / 400);
        const fadeOut = 1 - Math.max(0, (p.age - 400) / (POINT_LIFETIME - 400));
        const life = fadeIn * fadeOut;
        const radius = 500 + (1 - fadeOut) * 200;
        const alpha = life * 0.01;

        // Start gradient at 250px out — no visible center point
        const g = ctx.createRadialGradient(p.x, p.y, 250, p.x, p.y, radius);
        g.addColorStop(0, `rgba(133, 255, 137, ${alpha})`);
        g.addColorStop(1, "rgba(133, 255, 137, 0)");
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }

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
      ref={canvasRef}
      className="fixed inset-0 z-[9999] pointer-events-none hidden dark:block"
      aria-hidden="true"
    />
  );
}
