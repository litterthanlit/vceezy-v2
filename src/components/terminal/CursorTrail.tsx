"use client";

import { useEffect, useRef, useCallback } from "react";

const MAX_POINTS = 10;
const POINT_LIFETIME = 1400;
const MIN_DISTANCE = 24;

export default function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<{ x: number; y: number; age: number }[]>([]);
  const rafRef = useRef<number>(0);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const mouseRef = useRef({ x: 0, y: 0 });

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
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += dt;
        if (points[i].age > POINT_LIFETIME) points.splice(i, 1);
      }

      // Live cursor glow — massive, barely visible
      const liveGlow = ctx.createRadialGradient(mx, my, 0, mx, my, 350);
      liveGlow.addColorStop(0, "rgba(133, 255, 137, 0.025)");
      liveGlow.addColorStop(0.5, "rgba(133, 255, 137, 0.01)");
      liveGlow.addColorStop(1, "rgba(133, 255, 137, 0)");
      ctx.beginPath();
      ctx.arc(mx, my, 350, 0, Math.PI * 2);
      ctx.fillStyle = liveGlow;
      ctx.fill();

      // Trail: massive diffuse glow patches
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const life = 1 - p.age / POINT_LIFETIME;
        const radius = 280 + (1 - life) * 120; // 280–400px
        const alpha = life * 0.02;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        g.addColorStop(0, `rgba(133, 255, 137, ${alpha})`);
        g.addColorStop(0.5, `rgba(133, 255, 137, ${alpha * 0.3})`);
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
