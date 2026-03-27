"use client";

import { useEffect, useRef, useCallback } from "react";

const MAX_POINTS = 24;
const POINT_LIFETIME = 800;
const MIN_DISTANCE = 6;

export default function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<{ x: number; y: number; age: number; flicker: number }[]>([]);
  const rafRef = useRef<number>(0);
  const lastPosRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    if (dx * dx + dy * dy < MIN_DISTANCE * MIN_DISTANCE) return;

    lastPosRef.current = { x: e.clientX, y: e.clientY };

    const points = pointsRef.current;
    points.push({
      x: e.clientX,
      y: e.clientY,
      age: 0,
      flicker: Math.random(), // unique phase per point
    });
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

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += dt;
        if (points[i].age > POINT_LIFETIME) points.splice(i, 1);
      }

      if (points.length < 2) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      // Draw connected trail as a flickering line
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const life = 1 - curr.age / POINT_LIFETIME;

        // Flicker: each segment randomly pulses in/out
        const flickerSpeed = 12 + curr.flicker * 8;
        const flicker = Math.sin(now * flickerSpeed * 0.001 + curr.flicker * 100);
        const flickerAlpha = 0.5 + flicker * 0.5; // 0 to 1
        const alpha = life * flickerAlpha * 0.6;

        if (alpha < 0.01) continue;

        // Main bright line
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.strokeStyle = `rgba(133, 255, 137, ${alpha})`;
        ctx.lineWidth = life * 2 + 0.5;
        ctx.stroke();

        // Wider dim glow behind
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.strokeStyle = `rgba(133, 255, 137, ${alpha * 0.2})`;
        ctx.lineWidth = life * 8;
        ctx.stroke();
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
