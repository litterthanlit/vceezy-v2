"use client";

import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import { useCalm } from "@/lib/useCalm";
import { cn } from "@/lib/cn";
import { SoundIconJelly } from "./jelly";
import { nextSoundIcon, type SoundIconName } from "./shapes";
import { SoundIcon } from "./SoundIcon";

const HOLD_SECONDS = 2.3;
const MAX_PIXEL_RATIO = 2;

/**
 * A sound icon that melts into the next one. Controlled: it shows `icon`, and
 * asks for a different one through `onIconChange` when tapped or on autoplay.
 * Takes its colour from `currentColor`, runs only while on screen, and shows
 * the still icon when the visitor prefers reduced motion.
 */
export function SoundIconMorph({
  icon,
  onIconChange,
  autoplay = false,
  className,
}: {
  icon: SoundIconName;
  onIconChange: (icon: SoundIconName, by: "tap" | "autoplay") => void;
  autoplay?: boolean;
  className?: string;
}) {
  const reduced = useCalm();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const jellyRef = useRef<SoundIconJelly | null>(null);
  const heldRef = useRef(0);

  const onFrame = useEffectEvent((canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, seconds: number) => {
    const jelly = (jellyRef.current ??= new SoundIconJelly(icon));
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    jelly.advance(seconds);
    jelly.paint(ctx, getComputedStyle(canvas).color);

    heldRef.current += seconds;
    if (autoplay && heldRef.current > HOLD_SECONDS) {
      heldRef.current = 0;
      onIconChange(nextSoundIcon(icon), "autoplay");
    }
  });

  useEffect(() => {
    heldRef.current = 0;
    jellyRef.current?.show(icon);
  }, [icon, autoplay]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      // Frames stop while hidden; that gap must not count as time held.
      onFrame(canvas, ctx, last ? Math.min((now - last) / 1000, 0.1) : 0);
      last = now;
      frame = requestAnimationFrame(loop);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      jellyRef.current = null;
    };
  }, [reduced]);

  const push = (e: PointerEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - box.height / 2 };
    jellyRef.current?.push(at, box.width, box.height);
  };
  const release = () => jellyRef.current?.push(null, 1, 1);

  return (
    <button
      type="button"
      aria-label={`${icon} icon. Activate for the next one.`}
      onClick={() => onIconChange(nextSoundIcon(icon), "tap")}
      onPointerMove={push}
      onPointerLeave={release}
      onPointerCancel={release}
      onPointerUp={(e) => e.pointerType !== "mouse" && release()}
      className={cn("relative block touch-manipulation text-text-primary", className)}
    >
      {reduced ? (
        <SoundIcon name={icon} size="71%" className="absolute inset-0 m-auto max-h-[76%]" />
      ) : (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}
    </button>
  );
}
