"use client";

import { useCallback, useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/icons/logo-paths";
import { LogoMorph, loadMorphData } from "@/components/icons/logo-morph";
import type { MorphName } from "@/components/icons/logo-morph-data";

/**
 * VCEEZY logo — the exact vector crescents.
 *
 * It can morph into music shapes and back: a dancing waveform, a thumping
 * woofer, a cassette with spinning reels. Each change starts at the innermost
 * ring and travels outward. At rest it always renders the original paths.
 *
 *   morph="hover"  (default) plays while hovered, settles back on leave
 *   morph="loop"   plays continuously while on screen (heroes, loaders)
 *   morph={false}  static
 *
 * Reduced-motion users always get the static logo.
 */

const DEFAULT_SEQUENCE: readonly MorphName[] = ["waveform", "bass", "cassette"];

export default function VceezyLogo({
  className,
  morph = "hover",
  sequence = DEFAULT_SEQUENCE,
}: {
  className?: string;
  morph?: "hover" | "loop" | false;
  sequence?: readonly MorphName[];
}) {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const engineRef = useRef<LogoMorph | null>(null);
  const wantPlay = useRef(false);
  const enabled = !!morph && !reduced;

  const getEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    const data = await loadMorphData();
    engineRef.current ??= new LogoMorph(() => pathRefs.current, data);
    return engineRef.current;
  }, []);

  const start = useCallback(async () => {
    wantPlay.current = true;
    const engine = await getEngine();
    if (wantPlay.current) engine.play(sequence, { loop: true, leadIn: morph === "loop" });
  }, [getEngine, sequence, morph]);

  const settle = useCallback(() => {
    wantPlay.current = false;
    engineRef.current?.stop();
  }, []);

  // Hover mode: fetch the shapes when the browser is idle so the first hover
  // morphs instantly.
  useEffect(() => {
    if (!enabled || morph !== "hover") return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => void loadMorphData());
    return () => cancel(handle);
  }, [enabled, morph]);

  // Loop mode: play only while on screen.
  useEffect(() => {
    if (!enabled || morph !== "loop" || !svgRef.current) return;
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : settle()));
    io.observe(svgRef.current);
    return () => io.disconnect();
  }, [enabled, morph, start, settle]);

  // Settle and release on unmount or when motion gets disabled.
  useEffect(() => {
    if (enabled) return;
    wantPlay.current = false;
    engineRef.current?.destroy();
    engineRef.current = null;
    pathRefs.current.forEach((el, i) => el?.setAttribute("d", LOGO_PATHS[i]));
  }, [enabled]);

  useEffect(
    () => () => {
      wantPlay.current = false;
      engineRef.current?.destroy();
    },
    []
  );

  const hover = enabled && morph === "hover";

  return (
    <svg
      ref={svgRef}
      width="90"
      height="40"
      viewBox={LOGO_VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className ?? ""}
      onPointerEnter={hover ? start : undefined}
      onPointerLeave={hover ? settle : undefined}
      aria-label="VCEEZY"
      role="img"
    >
      {LOGO_PATHS.map((d, i) => (
        <path
          key={i}
          ref={(el) => {
            pathRefs.current[i] = el;
          }}
          d={d}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
