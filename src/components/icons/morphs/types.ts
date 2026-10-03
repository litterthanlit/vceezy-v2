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
  /** Target data from the build step (aligned outline, origin, meta). */
  piece: MorphPiece;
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
  /** Spring for this morph's transitions (in and out). */
  spring?: SpringConfig;
  /** Seconds between rings starting to move (innermost ring first). */
  stagger?: number;
  /** How long the target holds before morphing back. */
  holdMs?: number;

  /** Fresh state each time the morph is entered. */
  init(): S;
  /** Once per frame before any piece, for shared clocks / physics. */
  frame?(s: S, t: number, dt: number): void;
  /** Once per piece per frame, before its points — stash per-piece values in `s`. */
  piece?(s: S, f: PieceFrame): void;
  /** Live target position of point k (given its static target x, y). Default: unchanged. */
  point?(s: S, f: PieceFrame, x: number, y: number, k: number, out: Vec): void;
  /**
   * Where point k sits between its logo position (lx, ly) and live target
   * (tx, ty). Default: straight lerp by f.p. Use it for non-literal travel —
   * orbits, scatter, liquid wobble.
   */
  blend?(s: S, f: PieceFrame, lx: number, ly: number, tx: number, ty: number, k: number, out: Vec): void;

  /** Opacity for the whole piece this frame (0..1). Default 1. Reset to 1 at rest. */
  opacity?(s: S, f: PieceFrame): number;

  /** Called the moment a morph back to the logo begins (natural or interrupted). */
  onLeave?(s: S): void;
  /** Awaited before a natural (non-interrupted) morph back, e.g. reels coasting to a stop. */
  beforeLeave?(s: S): Promise<void>;
  /** Return true to keep the frame loop running (e.g. an internal animation is live). */
  busy?(s: S): boolean;
}

/** Helper so behaviour files get full inference on their state type. */
export const defineMorph = <S>(b: MorphBehavior<S>) => b;
