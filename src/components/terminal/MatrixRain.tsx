"use client";

import { useEffect, useRef, useCallback } from "react";

interface MatrixRainProps {
  onComplete: () => void;
  duration?: number;
}

const CHARS = "01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンVCEEZY";

export default function MatrixRain({ onComplete, duration = 5000 }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const fontSize = 14;
    const columns = Math.floor(canvas.width / fontSize);
    const drops: number[] = new Array(columns).fill(0).map(() => Math.random() * -50);

    let animId: number;
    const startTime = Date.now();

    const render = () => {
      const elapsed = Date.now() - startTime;
      const fadeOut = elapsed > duration - 1000 ? 1 - (elapsed - (duration - 1000)) / 1000 : 1;

      ctx.fillStyle = `rgba(5, 10, 5, 0.08)`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)];
        const brightness = 0.3 + Math.random() * 0.7;
        const g = Math.floor(200 + Math.random() * 55);
        ctx.fillStyle = `rgba(${Math.floor(g * 0.3)}, ${g}, ${Math.floor(g * 0.35)}, ${brightness * fadeOut})`;
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);

        // Head character is brighter
        if (Math.random() > 0.95) {
          ctx.fillStyle = `rgba(200, 255, 200, ${fadeOut})`;
          ctx.fillText(char, i * fontSize, drops[i] * fontSize);
        }

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 0.5 + Math.random() * 0.5;
      }

      if (elapsed < duration) {
        animId = requestAnimationFrame(render);
      } else {
        onComplete();
      }
    };

    animId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animId);
  }, [duration, onComplete]);

  useEffect(() => {
    const cleanup = draw();

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cleanup?.();
      window.removeEventListener("resize", handleResize);
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9997 }}
    />
  );
}
