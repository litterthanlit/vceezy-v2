"use client";

import { useEffect, useRef, useCallback } from "react";

const MAX_POINTS = 16;
const POINT_LIFETIME = 1200;
const MIN_DISTANCE = 12;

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

      // Age and cull
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += dt;
        if (points[i].age > POINT_LIFETIME) points.splice(i, 1);
      }

      // --- Large neon glow following the cursor (CRT phosphor bloom) ---
      const glowRadius = 120;
      const glowGradient = ctx.createRadialGradient(mx, my, 0, mx, my, glowRadius);
      glowGradient.addColorStop(0, "rgba(133, 255, 137, 0.12)");
      glowGradient.addColorStop(0.4, "rgba(133, 255, 137, 0.05)");
      glowGradient.addColorStop(1, "rgba(133, 255, 137, 0)");
      ctx.beginPath();
      ctx.arc(mx, my, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();

      // --- Trail: wide neon smears with CRT scanline texture ---
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const life = 1 - p.age / POINT_LIFETIME;
        const radius = 80 + (1 - life) * 40;
        const alpha = life * 0.1;

        // Outer neon bloom
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        g.addColorStop(0, `rgba(133, 255, 137, ${alpha})`);
        g.addColorStop(0.5, `rgba(133, 255, 137, ${alpha * 0.3})`);
        g.addColorStop(1, "rgba(133, 255, 137, 0)");
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();

        // CRT scanline slits through the glow
        if (life > 0.3) {
          ctx.save();
          ctx.globalAlpha = life * 0.15;
          const slitStart = Math.max(0, p.y - radius);
          const slitEnd = Math.min(canvas.height, p.y + radius);
          for (let sy = slitStart; sy < slitEnd; sy += 4) {
            const distFromCenter = Math.abs(sy - p.y) / radius;
            if (distFromCenter > 1) continue;
            const lineAlpha = (1 - distFromCenter) * 0.6;
            const halfWidth = Math.sqrt(1 - distFromCenter * distFromCenter) * radius * 0.7;
            ctx.fillStyle = `rgba(133, 255, 137, ${lineAlpha})`;
            ctx.fillRect(p.x - halfWidth, sy, halfWidth * 2, 1);
          }
          ctx.restore();
        }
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
