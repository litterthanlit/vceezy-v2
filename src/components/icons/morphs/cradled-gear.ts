import type { MorphPiece } from "../logo-morph-data";
import { clamp01 } from "./fx";
import { compileSvgPath, morphPresence, renderAffine, smoothstep, type CompiledPath } from "./mask-kit";
import { defineMorph, type PieceFrame, type Vec } from "./types";

/**
 * Gear held in the logo's outer crescents: pads, keys, faders, drum, mic and
 * note. Drawings live in scripts/icons/morphs/*.mjs; the first piece of each
 * carries its cut-outs and loose parts. This file only plays them.
 */

const CX = 667;
const CY = 290;
/** ~115 bpm, shared with the woofer so the set keeps one tempo. */
const STEP = 0.26;
const ARRIVED = 0.92;

interface Part {
  path: CompiledPath;
  /** Middle of the part, which it grows from. */
  x: number;
  y: number;
}

interface Carving {
  cut: CompiledPath;
  /** Loose ink drawn on top. */
  parts: Part[];
  /** Clear space round each loose part. */
  halos: Part[];
  travel: readonly number[];
  pivots: readonly number[];
}

const carvings = new WeakMap<MorphPiece, Carving>();

function part(d: string): Part {
  const path = compileSvgPath(d);
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < path.coords.length; i += 2) {
    left = Math.min(left, path.coords[i]);
    right = Math.max(right, path.coords[i]);
    top = Math.min(top, path.coords[i + 1]);
    bottom = Math.max(bottom, path.coords[i + 1]);
  }
  return { path, x: (left + right) / 2, y: (top + bottom) / 2 };
}

function carvingOf(piece: MorphPiece): Carving {
  const known = carvings.get(piece);
  if (known) return known;
  const meta = piece.meta ?? {};
  const strings = (v: unknown) => (typeof v === "string" ? v.split("|") : []);
  const numbers = (v: unknown) => (Array.isArray(v) ? (v as number[]) : []);
  const carving: Carving = {
    cut: compileSvgPath(typeof meta.cut === "string" ? meta.cut : ""),
    parts: strings(meta.parts).map(part),
    halos: strings(meta.halos).map(part),
    travel: numbers(meta.travel),
    pivots: numbers(meta.pivots),
  };
  carvings.set(piece, carving);
  return carving;
}

interface State {
  /** Seconds played; starts once the shape has arrived. */
  time: number;
  playing: boolean;
  /** 0..1 strength of the playing, which fades as the shape leaves. */
  live: number;
  /** 0..1 how open the cut-outs are. */
  open: number;
  carving: Carving | null;
}

/** Where a loose part sits this frame. Writes into a shared object. */
interface Pose {
  scale: number;
  turn: number;
  dx: number;
  dy: number;
  /** Turning point; the part's middle when null. */
  pivot: readonly [number, number] | null;
}
const pose: Pose = { scale: 1, turn: 0, dx: 0, dy: 0, pivot: null };

interface Player {
  holdMs?: number;
  /** How far the crescents open this frame, 0..1. Default: a nudge on every other beat. */
  breath?(s: State): number;
  /** Move a point of the object itself. */
  point?(s: State, f: PieceFrame, x: number, y: number, out: Vec): void;
  /** Move loose part `i` (and its halo). */
  loose?(s: State, i: number, pose: Pose): void;
  /** Turn and lift of the main cut-out, for objects that move as one. */
  sway?(s: State): readonly [turn: number, dy: number];
}

/** A struck envelope: up in 30 ms, then a decay. */
const struck = (age: number, decay = 9) => (age < 0 ? 0 : age < 0.03 ? age / 0.03 : Math.exp(-decay * (age - 0.03)));

/** Loudest recent hit of `voice` in a looping pattern of steps. */
function hits(time: number, pattern: readonly (readonly number[])[], voice: number, decay?: number, step = STEP) {
  const now = Math.floor(time / step);
  let level = 0;
  for (let j = Math.max(0, now - 3); j <= now; j++) {
    if (pattern[j % pattern.length].includes(voice)) level = Math.max(level, struck(time - j * step, decay));
  }
  return level;
}

function render(s: State, list: Part[], player: Player): string {
  let d = "";
  list.forEach((p, i) => {
    pose.scale = 1;
    pose.turn = pose.dx = pose.dy = 0;
    pose.pivot = null;
    player.loose?.(s, i, pose);
    const [ox, oy] = pose.pivot ?? [p.x, p.y];
    const scale = pose.scale * (0.6 + 0.4 * s.open);
    d += renderAffine(p.path, ox, oy, scale, scale, pose.turn, pose.dx, pose.dy);
  });
  return d;
}

const cradled = (player: Player) =>
  defineMorph<State>({
    fx: { goo: 0.35, swirl: 0, pull: 0.1, wobble: 0, drag: 0.18, stretch: 0.1, hang: 0.12 },
    holdMs: player.holdMs ?? 3200,

    init: () => ({ time: 0, playing: false, live: 0, open: 0, carving: null }),

    frame(s, _t, dt, ctx) {
      const presence = morphPresence(ctx.progress);
      if (!ctx.leaving && presence >= ARRIVED) s.playing = true;
      if (s.playing) s.time += dt;
      s.live = s.playing ? presence * (1 - ctx.leave) : 0;
      s.open = smoothstep(0.45, 0.95, presence);
    },

    piece(s, f) {
      if (f.i === 0) s.carving = carvingOf(f.piece);
    },

    point(s, f, x, y, _k, out) {
      out[0] = x;
      out[1] = y;
      if (f.piece.meta?.role !== "cradle") {
        player.point?.(s, f, x, y, out);
        return;
      }
      const spread = 1 + 0.026 * s.live * (player.breath?.(s) ?? struck(s.time % (4 * STEP), 6));
      out[0] = CX + (x - CX) * spread;
      out[1] = CY + (y - CY) * (1 + (spread - 1) * 0.45);
    },

    cutoutRule: "nonzero",
    cutout(s) {
      if (!s.carving || s.open <= 0.01) return "";
      const [turn, dy] = player.sway?.(s) ?? [0, 0];
      return renderAffine(s.carving.cut, CX, CY, s.open, s.open, turn, 0, dy) + render(s, s.carving.halos, player);
    },

    detail(s) {
      return s.carving && s.open > 0.01 ? render(s, s.carving.parts, player) : "";
    },

    detailOpacity: (s) => clamp01(s.open * 1.2),

    busy: () => true,
  });

const number = (v: unknown) => (typeof v === "number" ? v : 0);

/** Pads 0–5 are the middle columns (pieces), 6–11 the outer ones (loose), back row first. */
const BEAT = [[4, 6], [9], [3], [9, 0], [4], [5, 9], [3, 7], [10]];
const dip = (s: State, pad: number) => 0.17 * s.live * hits(s.time, BEAT, pad);

export const pads = cradled({
  point(s, f, x, y, out) {
    const k = dip(s, number(f.piece.meta?.pad));
    const [ox, oy] = f.piece.origin;
    out[0] = x + (ox - x) * k;
    out[1] = y + (oy - y) * k + 30 * k;
  },
  loose(s, i, p) {
    const k = dip(s, 6 + i);
    p.scale = 1 - k;
    p.dy = 30 * k;
  },
});

/** Key numbers run left to right; the middle one is the first loose part. */
const ARPEGGIO = [[0], [2], [4], [6], [5], [3], [1], [3]];
const press = (s: State, key: number) => 15 * s.live * hits(s.time, ARPEGGIO, key, 5);

export const keys = cradled({
  // The far end is the hinge, so only the near end drops.
  point(s, f, _x, y, out) {
    out[1] = y + press(s, number(f.piece.meta?.key)) * clamp01((y - 104) / 372);
  },
  loose(s, i, p) {
    if (i > 0) return;
    p.pivot = [CX, 104];
    p.dy = press(s, 3) * 0.6;
  },
});

const RIDE = [1.7, 2.3, 1.3, 2.9, 2.0];

export const faders = cradled({
  holdMs: 3600,
  loose(s, i, p) {
    const level = 1.1 * s.live * Math.sin(s.time * RIDE[i]) * (i % 2 ? 1 : -1);
    p.dx = (s.carving?.travel[i * 2] ?? 0) * level;
    p.dy = (s.carving?.travel[i * 2 + 1] ?? 0) * level;
  },
});

/** Sticks 0 (left) and 1 (right). */
const ROLL = [[0], [], [1], [0], [], [1], [0], [1]];

/** 0 on the skin, 1 lifted: up quickly after a hit, down fast into the next. */
function lift(time: number, stick: number) {
  const now = Math.floor(time / STEP);
  let since = time;
  for (let j = now; j >= Math.max(0, now - ROLL.length); j--) {
    if (ROLL[j % ROLL.length].includes(stick)) {
      since = time - j * STEP;
      break;
    }
  }
  let until = Infinity;
  for (let j = now + 1; j <= now + ROLL.length; j++) {
    if (ROLL[j % ROLL.length].includes(stick)) {
      until = j * STEP - time;
      break;
    }
  }
  return smoothstep(0, 0.13, since) * smoothstep(0, 0.09, until);
}

export const drum = cradled({
  point(s, f, _x, y, out) {
    const hit = s.live * Math.max(hits(s.time, ROLL, 0, 14), hits(s.time, ROLL, 1, 14));
    out[1] = f.piece.meta?.role === "skin" ? y + 7 * hit : y + 3 * hit;
  },
  loose(s, i, p) {
    const [x = CX, y = CY] = s.carving?.pivots.slice(i * 2, i * 2 + 2) ?? [];
    p.pivot = [x, y];
    const up = s.live * lift(s.time, i);
    p.turn = 0.07 * up * (i ? 1 : -1);
    p.dy = -20 * up;
  },
});

/** A sung line: syllables of different lengths, with breaths between. */
const voice = (t: number) => Math.max(0, Math.sin(t * 5.2) * 0.6 + Math.sin(t * 8.3 + 0.4) * 0.35 + 0.15);

export const mic = cradled({
  breath: (s) => 1.6 * voice(Math.max(0, s.time - 0.09)),
  point(s, f, x, y, out) {
    if (f.piece.meta?.role !== "ring") return;
    const k = 1 + 0.085 * s.live * voice(s.time);
    out[0] = CX + (x - CX) * k;
    out[1] = CY + (y - CY) * k;
  },
});

const rock = (s: State): [number, number] => {
  const phase = (s.time * Math.PI) / (2 * STEP);
  return [0.045 * s.live * Math.sin(phase), -11 * s.live * Math.abs(Math.sin(phase))];
};

export const note = cradled({
  sway: rock,
  point(s, _f, x, y, out) {
    const [turn, dy] = rock(s);
    const [c, n] = [Math.cos(turn), Math.sin(turn)];
    out[0] = CX + (x - CX) * c - (y - CY) * n;
    out[1] = CY + (x - CX) * n + (y - CY) * c + dy;
  },
});
