"use client";

import { useEffect, useRef } from "react";

const CHARS = [".", ":", "+", "~", "*"];

export default function CursorDither() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -100, y: -100 });
  const trail = useRef<{ x: number; y: number; age: number; char: string; drift: { dx: number; dy: number } }[]>([]);

  useEffect(() => {
    // No cursor trail on touch devices
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) return;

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

    const onMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", onMove);

    let frame: number;
    let lastSpawn = 0;

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);

      // Spawn 1 character every 150ms
      if (time - lastSpawn > 150 && mouse.current.x > 0) {
        const spread = 80;
        trail.current.push({
          x: mouse.current.x + (Math.random() - 0.5) * spread,
          y: mouse.current.y + (Math.random() - 0.5) * spread,
          age: 0,
          char: CHARS[Math.floor(Math.random() * CHARS.length)],
          drift: { dx: (Math.random() - 0.5) * 0.15, dy: (Math.random() - 0.5) * 0.15 },
        });
        lastSpawn = time;
      }

      if (trail.current.length > 20) {
        trail.current = trail.current.slice(-20);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = trail.current.length - 1; i >= 0; i--) {
        const p = trail.current[i];
        p.age++;
        p.x += p.drift.dx;
        p.y += p.drift.dy;

        const life = 1 - p.age / 70; // fade over ~1.2 seconds
        if (life <= 0) {
          trail.current.splice(i, 1);
          continue;
        }

        const alpha = life * 0.05;
        ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        ctx.fillText(p.char, Math.round(p.x), Math.round(p.y));
      }
    };

    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9992 }}
    />
  );
}
