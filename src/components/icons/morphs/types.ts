import type { MorphPiece } from "../logo-morph-data";

/** Scratch output for point callbacks: write [x, y] into it. */
export type Vec = [number, number];

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass?: number;
}

/** Everything a behaviour knows about one piece on one frame. */
export interface PieceFrame {
  /** Piece index in logo order [L0, R0, L1, R1, L2, R2, L3, R3]; 0/1 = outermost pair. */
  i: number;
  /** Morph progress from the spring: 0 = exact logo, 1 = target. Can overshoot. */
  p: number;
  /** `p` clamped to 0..1 — scale live motion by it so it fades in and out with the morph. */
  amt: number;
  /** Seconds since this morph target was entered. */
  t: number;
  /** True while morphing back toward the logo. */
  leaving: boolean;
  /**
   * `leaving` as a continuous 0..1 that eases over ~0.15s, so in/out
   * differences don't pop when a hover flips direction mid-flight.
   */
  leave: number;
  /** Target data from the build step (aligned outline, origin, meta). */
  piece: MorphPiece;
  /** Progress velocity in 1/s (signed, smoothed). 0 at rest — handy for squash & stretch. */
  v: number;
  /** This piece's logo outline (128 flat x,y points) — exactly what p = 0 draws. */
  logo: readonly number[];
}

/**
 * Transit effects (see ./fx). Every field is optional; omitted fields keep
 * the engine default (fx.DEFAULT_FX). Amounts are roughly 0..1, 0 = off.
 */
export interface FxConfig {
  /** Multiplier on every effect except `hang`. */
  intensity?: number;
  /** Extra orbit around the logo centre mid-flight, in turns, for the innermost ring (outer rings turn less). Clockwise. */
  swirl?: number;
  /** How far pieces gather toward the centre mid-flight (0..1). */
  pull?: number;
  /** Liquid wobble of the outline mid-flight. */
  wobble?: number;
  /** Leading edge arrives first, trailing edge lags: pieces stretch like drops (0..0.9). */
  drag?: number;
  /** Squash & stretch along the direction of travel, from velocity. */
  stretch?: number;
  /** Liquid-metal melt: pieces merge where they meet mid-flight. Never applied at rest or while holding. */
  goo?: number;
  /** Hang time (0..0.9): pieces launch and land fast but linger mid-flight, so in-betweens stay on screen longer. */
  hang?: number;
  /** Multiplier on all of the above while morphing back to the logo. */
  out?: number;
}

/** Shared, engine-owned view passed to `frame` (the same object every frame — read it, don't keep it). */
export interface FrameContext {
  /** True while morphing back toward the logo. */
  leaving: boolean;
  /** `leaving` eased to a continuous 0..1 (see PieceFrame.leave). */
  leave: number;
  /** Live spring progress of all 8 pieces, in logo order. Can overshoot. */
  progress: readonly number[];
}

/**
 * Runtime behaviour for one morph target. The engine owns timing, springs and
 * drawing; a behaviour shapes what the target does while it is on screen
 * (`point`) and, optionally, how pieces travel there (`blend`).
 *
 * Every hook is optional except `init`. Hooks run every frame for 8 pieces ×
 * 128 points, so keep `point`/`blend` allocation-free: write into `out`.
 */
export interface MorphBehavior<S = unknown> {
  /** Spring for this morph's transitions (in, and out unless `leaveSpring` is set). */
  spring?: SpringConfig;
  /** Spring for morphing back to the logo. Default: `spring` if set, else the engine's snappier return. */
  leaveSpring?: SpringConfig;
  /** Seconds between rings starting to move (innermost ring first, in both directions). */
  stagger?: number;
  /** Stagger for morphing back to the logo (still innermost first). Default: `stagger`. */
  leaveStagger?: number;
  /**
   * Tune the engine's transit effects for this morph (merged over the
   * defaults), or `false` for a plain straight lerp. Ignored for travel when
   * the behaviour defines `blend` — then only `fx.goo` applies, and only if set.
   */
  fx?: FxConfig | false;
  /** How long the target holds before morphing back. */
  holdMs?: number;

  /** Fresh state each time the morph is entered from the logo. */
  init(): S;
  /**
   * Called whenever the target is entered: right after `init` on a fresh
   * entry, and again (state kept, no `init`) when it is re-entered while
   * morphing back. Runs before that transition's first frame.
   */
  onEnter?(s: S): void;
  /** Once per frame before any piece, for shared clocks / physics. `ctx` sees every piece's progress. */
  frame?(s: S, t: number, dt: number, ctx: FrameContext): void;
  /** Once per piece per frame, in piece order 0…7, before its points — stash per-piece values in `s`. */
  piece?(s: S, f: PieceFrame): void;
  /** Live target position of point k (given its static target x, y). Default: unchanged. */
  point?(s: S, f: PieceFrame, x: number, y: number, k: number, out: Vec): void;
  /**
   * Where point k sits between its logo position (lx, ly) and live target
   * (tx, ty). Default: the engine's transit effects (./fx, tuned by `fx`).
   * Use it for fully custom travel — `fx.createBlend()` / `fx.lerp` are
   * ready-made blends to start from or wrap.
   */
  blend?(s: S, f: PieceFrame, lx: number, ly: number, tx: number, ty: number, k: number, out: Vec): void;

  /** Opacity for the whole piece this frame (0..1). Default 1. Reset to 1 at rest. */
  opacity?(s: S, f: PieceFrame): number;

  /**
   * Optional negative-space cutout SVG path (`d`) applied via a transparent SVG
   * `<mask>` over the 8 morphed paths. Return "" when no cutout is needed.
   */
  cutout?(s: S, ctx: FrameContext): string;
  /** How overlapping cut-outs combine: "evenodd" (default) lets one refill another, "nonzero" merges them. */
  cutoutRule?: "evenodd" | "nonzero";
  /**
   * Optional unmasked foreground SVG path (`d`) rendered in `currentColor` on
   * top of the masked paths (e.g. a turntable tonearm or spindle dot sitting
   * inside a negative-space halo). Return "" when unused.
   */
  detail?(s: S, ctx: FrameContext): string;
  /** Opacity for the foreground `detail` path (0..1). Default 1. */
  detailOpacity?(s: S, ctx: FrameContext): number;

  /** Called the moment a morph back to the logo begins (natural or interrupted). */
  onLeave?(s: S): void;
  /** Awaited before a natural (non-interrupted) morph back, e.g. reels coasting to a stop. */
  beforeLeave?(s: S): Promise<void>;
  /** Return true to keep the frame loop running (e.g. an internal animation is live). */
  busy?(s: S): boolean;
}

/** Helper so behaviour files get full inference on their state type. */
export const defineMorph = <S>(b: MorphBehavior<S>) => b;
