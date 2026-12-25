"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/icons/logo-paths";
import { GOO_REST, LogoMorph, loadMorphData, type GooFilter, type MorphLayers } from "@/components/icons/logo-morph";
import type { MorphName } from "@/components/icons/logo-morph-data";

/**
 * VCEEZY logo — the exact vector crescents.
 *
 * It can morph into music shapes and back: a dancing waveform, a thumping
 * woofer, an 808 sub wave, a cassette with spinning reels. Each change starts at the innermost
 * ring and travels outward, and pieces can melt together mid-flight (a goo
 * filter the engine attaches only while they move). At rest it always
 * renders the original paths.
 *
 *   morph="hover"  (default) plays while hovered, settles back on leave
 *   morph="loop"   plays continuously while on screen (heroes, loaders)
 *   morph="click"  each click / tap / Enter steps logo → shape → shape … → logo
 *   morph={false}  static
 *
 * Or drive it from anywhere with `shape`: the logo morphs to that shape and
 * holds it (live) until `shape` changes; `null` = the logo. For example
 * `<VceezyLogo shape={isPlaying ? "waveform" : null} />`. A controlled
 * `shape` overrides the hover/loop behaviour; with morph="click" it reports
 * clicks through `onShapeChange` and you decide what to show.
 *
 * Reduced-motion users always get the static logo.
 */

const DEFAULT_SEQUENCE: readonly MorphName[] = ["waveform", "bass", "808", "cassette"];

/** The shape after `current` in click order: logo → each of `sequence` → logo. */
function nextShape(sequence: readonly MorphName[], current: MorphName | null) {
  const i = current ? sequence.indexOf(current) : -1;
  return i + 1 < sequence.length ? sequence[i + 1] : null;
}

export default function VceezyLogo({
  className,
  morph = "hover",
  sequence = DEFAULT_SEQUENCE,
  shape,
  onShapeChange,
}: {
  className?: string;
  morph?: "hover" | "loop" | "click" | false;
  sequence?: readonly MorphName[];
  /** Controlled shape to morph to and hold; `null` = the logo. Leave undefined for `morph` behaviour. */
  shape?: MorphName | null;
  /** Called with the next shape when the logo is clicked in morph="click" mode. */
  onShapeChange?: (shape: MorphName | null) => void;
}) {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const groupRef = useRef<SVGGElement>(null);
  const maskedGroupRef = useRef<SVGGElement>(null);
  const cutoutRef = useRef<SVGPathElement>(null);
  const detailRef = useRef<SVGPathElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const matrixRef = useRef<SVGFEColorMatrixElement>(null);
  const engineRef = useRef<LogoMorph | null>(null);
  const wantPlay = useRef(false);
  const [clicked, setClicked] = useState<MorphName | null>(null);
  const enabled = (!!morph || shape !== undefined) && !reduced;
  // What the logo should be showing when it is told rather than left to hover/loop.
  const current = shape !== undefined ? shape : morph === "click" ? clicked : undefined;
  const controlled = current !== undefined;
  const uid = useId().replace(/[^\w-]/g, "");
  const gooId = `vz-goo-${uid}`;
  const maskId = `vz-mask-${uid}`;

  const getEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    const data = await loadMorphData();
    const goo = (): GooFilter | null =>
      groupRef.current && blurRef.current && matrixRef.current
        ? { group: groupRef.current, blur: blurRef.current, matrix: matrixRef.current, url: `url(#${gooId})` }
        : null;
    const layers = (): MorphLayers | null =>
      maskedGroupRef.current && cutoutRef.current && detailRef.current
        ? {
            maskedGroup: maskedGroupRef.current,
            maskUrl: `url(#${maskId})`,
            cutoutPath: cutoutRef.current,
            detailPath: detailRef.current,
          }
        : null;
    engineRef.current ??= new LogoMorph(() => pathRefs.current, data, goo, layers);
    return engineRef.current;
  }, [gooId, maskId]);

  const start = useCallback(async () => {
    wantPlay.current = true;
    const engine = await getEngine();
    if (wantPlay.current) engine.play(sequence, { loop: true, leadIn: morph === "loop" });
  }, [getEngine, sequence, morph]);

  const settle = useCallback(() => {
    wantPlay.current = false;
    engineRef.current?.stop();
  }, []);

  // Controlled / click mode: morph to the requested shape and hold it.
  const requested = useRef<MorphName | null | undefined>(undefined);
  useEffect(() => {
    if (!enabled || current === undefined) return;
    requested.current = current;
    // Nothing to do until the first real shape is asked for.
    if (current === null && !engineRef.current) return;
    void getEngine().then((engine) => {
      if (requested.current === current) void engine.show(current);
    });
  }, [enabled, current, getEngine]);

  const step = useCallback(() => {
    const next = nextShape(sequence, current ?? null);
    if (shape === undefined) setClicked(next);
    onShapeChange?.(next);
  }, [sequence, current, shape, onShapeChange]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<SVGSVGElement>) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      step();
    },
    [step]
  );

  // Hover / click modes: fetch the shapes when the browser is idle so the
  // first interaction morphs instantly.
  useEffect(() => {
    if (!enabled || morph === "loop") return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => void loadMorphData());
    return () => cancel(handle);
  }, [enabled, morph]);

  // Loop mode: play only while on screen.
  useEffect(() => {
    if (!enabled || morph !== "loop" || controlled || !svgRef.current) return;
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : settle()));
    io.observe(svgRef.current);
    return () => io.disconnect();
  }, [enabled, morph, controlled, start, settle]);

  // Settle and release on unmount or when motion gets disabled.
  useEffect(() => {
    if (enabled) return;
    wantPlay.current = false;
    engineRef.current?.destroy();
    engineRef.current = null;
    pathRefs.current.forEach((el, i) => {
      el?.setAttribute("d", LOGO_PATHS[i]);
      el?.removeAttribute("opacity");
    });
    groupRef.current?.removeAttribute("filter");
    maskedGroupRef.current?.removeAttribute("mask");
    cutoutRef.current?.setAttribute("d", "");
    detailRef.current?.setAttribute("d", "");
    detailRef.current?.removeAttribute("opacity");
  }, [enabled]);

  useEffect(
    () => () => {
      wantPlay.current = false;
      engineRef.current?.destroy();
    },
    []
  );

  const hover = enabled && morph === "hover" && !controlled;
  const clickable = morph === "click";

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
      onClick={clickable ? step : undefined}
      onKeyDown={clickable ? onKeyDown : undefined}
      tabIndex={clickable ? 0 : undefined}
      role={clickable ? "button" : "img"}
      aria-label={clickable ? `VCEEZY — ${current ? `playing ${current}` : "logo"}. Activate for the next animation.` : "VCEEZY"}
      style={clickable ? { cursor: "pointer" } : undefined}
    >
      {/* Keyed on the props, not reduced motion, so server and client markup match. */}
      {(morph || shape !== undefined) && (
        <defs>
          {/* Liquid-metal melt: blur, then re-harden the alpha edge. The engine
              animates both and attaches it to the group only mid-flight. */}
          <filter id={gooId} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
            <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation={GOO_REST.stdDeviation} />
            <feColorMatrix ref={matrixRef} type="matrix" values={GOO_REST.values} />
          </filter>
          {/* Transparent negative-space cutout mask. Attached only while a morph
              returns non-empty cutout geometry. */}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-160" y="-160" width="1661" height="915">
            <rect x="-160" y="-160" width="1661" height="915" fill="white" />
            <path ref={cutoutRef} d="" fill="black" fillRule="evenodd" />
          </mask>
        </defs>
      )}
      <g ref={groupRef}>
        <g ref={maskedGroupRef}>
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
        </g>
        <path ref={detailRef} d="" fill="currentColor" fillRule="evenodd" />
      </g>
    </svg>
  );
}
