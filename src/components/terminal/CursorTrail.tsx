"use client";

import { useEffect, useRef, useCallback } from "react";

interface Point {
  x: number;
  y: number;
  age: number;
}

const MAX_POINTS = 20;
const POINT_LIFETIME = 600; // ms
const MIN_DISTANCE = 8; // px between points

export default function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<Point[]>([]);
  const rafRef = useRef<number>(0);
  const lastPosRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    if (dx * dx + dy * dy < MIN_DISTANCE * MIN_DISTANCE) return;

    lastPosRef.current = { x: e.clientX, y: e.clientY };

    const points = pointsRef.current;
    points.push({ x: e.clientX, y: e.clientY, age: 0 });
    if (points.length > MAX_POINTS) points.shift();
  }, []);

  useEffect(() => {
    // Respect prefers-reduced-motion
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

      // Age points and remove dead ones
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += dt;
        if (points[i].age > POINT_LIFETIME) {
          points.splice(i, 1);
        }
      }

      // Draw trail
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const life = 1 - p.age / POINT_LIFETIME;
        const alpha = life * 0.4;
        const size = life * 3 + 1;

        // Glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, size + 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(133, 255, 137, ${alpha * 0.15})`;
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(133, 255, 137, ${alpha})`;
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
