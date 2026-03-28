"use client";

import { useEffect, useRef } from "react";

export default function CursorDither() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -100, y: -100 });
  const trail = useRef<{ x: number; y: number; age: number; size: number; drift: { dx: number; dy: number } }[]>([]);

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

      // Spawn particles every ~60ms (calmer)
      if (time - lastSpawn > 60 && mouse.current.x > 0) {
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const spread = 60;
          trail.current.push({
            x: mouse.current.x + (Math.random() - 0.5) * spread,
            y: mouse.current.y + (Math.random() - 0.5) * spread,
            age: 0,
            size: Math.random() < 0.4 ? 2 : 1,
            drift: { dx: (Math.random() - 0.5) * 0.3, dy: (Math.random() - 0.5) * 0.3 },
          });
        }
        lastSpawn = time;
      }

      // Cap trail length
      if (trail.current.length > 80) {
        trail.current = trail.current.slice(-80);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = trail.current.length - 1; i >= 0; i--) {
        const p = trail.current[i];
        p.age++;
        p.x += p.drift.dx;
        p.y += p.drift.dy;

        const life = 1 - p.age / 50; // fade over 50 frames (~830ms)
        if (life <= 0) {
          trail.current.splice(i, 1);
          continue;
        }

        const alpha = life * 0.06; // very low opacity
        ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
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
