"use client";

import { useEffect, useRef, useCallback } from "react";

interface StarfieldProps {
  isWarping?: boolean;
  className?: string;
}

interface Star {
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
}

export default function Starfield({ isWarping = false, className }: StarfieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const speedRef = useRef(2);
  const warpingRef = useRef(false);
  const reducedMotionRef = useRef(false);

  // Keep warpingRef in sync with prop
  useEffect(() => {
    warpingRef.current = isWarping;
  }, [isWarping]);

  const initStars = useCallback((width: number, height: number) => {
    const stars: Star[] = [];
    for (let i = 0; i < 200; i++) {
      const x = (Math.random() - 0.5) * width;
      const y = (Math.random() - 0.5) * height;
      const z = Math.random() * 2000;
      stars.push({ x, y, z, prevX: 0, prevY: 0 });
    }
    starsRef.current = stars;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Check reduced motion preference
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = motionQuery.matches;

    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (starsRef.current.length === 0) {
        initStars(w, h);
      }
    };

    resize();
    window.addEventListener("resize", resize);

    // Mouse parallax
    const handleMouse = (e: MouseEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    };
    window.addEventListener("mousemove", handleMouse);

    const starColor = "#85FF89";
    const starColorFallback = "#378350";
    const color = starColor || starColorFallback;

    // Reduced motion: draw static stars once
    if (reducedMotionRef.current) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const focalLength = w * 0.5;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);
      for (const star of starsRef.current) {
        const screenX = (star.x / star.z) * focalLength + cx;
        const screenY = (star.y / star.z) * focalLength + cy;
        const size = (1 - star.z / 2000) * 2.5;
        const opacity = 1 - star.z / 2000;

        ctx.globalAlpha = opacity;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(screenX, screenY, Math.max(size, 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("mousemove", handleMouse);
      };
    }

    // Animation loop
    let lastTime = performance.now();

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 3); // normalize to ~60fps, cap at 3x
      lastTime = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const focalLength = w * 0.5;

      // Target speed
      const targetSpeed = warpingRef.current ? 40 : 2;
      speedRef.current = lerp(speedRef.current, targetSpeed, 0.05 * dt);
      const speed = speedRef.current;

      // Mouse parallax offset
      const offsetX = (mouseRef.current.x - w / 2) * 0.05;
      const offsetY = (mouseRef.current.y - h / 2) * 0.05;
      const cx = w / 2 + offsetX;
      const cy = h / 2 + offsetY;

      ctx.clearRect(0, 0, w, h);

      for (const star of starsRef.current) {
        // Store previous screen position before moving
        const prevScreenX = (star.x / star.z) * focalLength + cx;
        const prevScreenY = (star.y / star.z) * focalLength + cy;

        // Move star closer
        star.z -= speed * dt;

        // Reset star if it passed the camera
        if (star.z <= 0) {
          star.z = 2000;
          star.x = (Math.random() - 0.5) * w;
          star.y = (Math.random() - 0.5) * h;
          // Skip drawing trail for reset stars
          star.prevX = 0;
          star.prevY = 0;
          continue;
        }

        const screenX = (star.x / star.z) * focalLength + cx;
        const screenY = (star.y / star.z) * focalLength + cy;
        const size = (1 - star.z / 2000) * 2.5;
        const opacity = 1 - star.z / 2000;

        ctx.globalAlpha = opacity;
        ctx.fillStyle = color;

        // Draw trails when speed is elevated
        if (speed > 3) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(size * 0.6, 0.5);
          ctx.beginPath();
          ctx.moveTo(prevScreenX, prevScreenY);
          ctx.lineTo(screenX, screenY);
          ctx.stroke();
        }

        // Draw star dot
        ctx.beginPath();
        ctx.arc(screenX, screenY, Math.max(size, 0.5), 0, Math.PI * 2);
        ctx.fill();

        star.prevX = screenX;
        star.prevY = screenY;
      }

      ctx.globalAlpha = 1;
      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouse);
    };
  }, [initStars]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
