"use client";

import { useEffect, useRef } from "react";

export default function CursorDither() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -100, y: -100 });
  const trail = useRef<{ x: number; y: number; age: number }[]>([]);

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

      // Spawn particles every ~30ms
      if (time - lastSpawn > 30 && mouse.current.x > 0) {
        // Spawn 2-3 dithered dots near cursor
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          trail.current.push({
            x: mouse.current.x + (Math.random() - 0.5) * 16,
            y: mouse.current.y + (Math.random() - 0.5) * 16,
            age: 0,
          });
        }
        lastSpawn = time;
      }

      // Cap trail length
      if (trail.current.length > 60) {
        trail.current = trail.current.slice(-60);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw trail
      for (let i = trail.current.length - 1; i >= 0; i--) {
        const p = trail.current[i];
        p.age++;

        const life = 1 - p.age / 30; // fade over 30 frames (~500ms)
        if (life <= 0) {
          trail.current.splice(i, 1);
          continue;
        }

        // Dither pattern: alternate between 1px and 2px dots
        const size = p.age % 3 === 0 ? 2 : 1;
        const alpha = life * 0.12; // very subtle

        ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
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
