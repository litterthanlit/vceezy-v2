"use client";

import { useEffect, useRef } from "react";

const CHARS = [".", ":", ";", "+", "*", "~", "0", "1", "#", "%", "x", "/", "\\"];

export default function CursorDither() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -100, y: -100 });
  const trail = useRef<{ x: number; y: number; age: number; char: string; drift: { dx: number; dy: number } }[]>([]);

  useEffect(() => {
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

      if (time - lastSpawn > 70 && mouse.current.x > 0) {
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const spread = 50;
          trail.current.push({
            x: mouse.current.x + (Math.random() - 0.5) * spread,
            y: mouse.current.y + (Math.random() - 0.5) * spread,
            age: 0,
            char: CHARS[Math.floor(Math.random() * CHARS.length)],
            drift: { dx: (Math.random() - 0.5) * 0.3, dy: (Math.random() - 0.5) * 0.3 },
          });
        }
        lastSpawn = time;
      }

      if (trail.current.length > 60) {
        trail.current = trail.current.slice(-60);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = trail.current.length - 1; i >= 0; i--) {
        const p = trail.current[i];
        p.age++;
        p.x += p.drift.dx;
        p.y += p.drift.dy;

        const life = 1 - p.age / 50;
        if (life <= 0) {
          trail.current.splice(i, 1);
          continue;
        }

        const alpha = life * 0.08;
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
