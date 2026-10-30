import type { FxConfig, PieceFrame, Vec } from "./types";

/**
 * Transit effects — how pieces travel between the logo and a morph target.
 *
 * A blend maps one outline point from its logo position (lx, ly) and live
 * target (tx, ty) to where it is drawn this frame. Every blend here lands on
 * the exact logo at p = 0 and the exact live target at p = 1; mid-flight it is
 * free to be anything. Spring overshoot (p < 0 or p > 1) extrapolates the
 * travel smoothly while the mid-flight effects stay off.
 *
 * Effects (each 0 = off):
 *   swirl    pieces orbit the logo centre mid-flight and turn with the orbit,
 *            the core fastest (a vortex)
 *   pull     they implode toward the centre on the way and burst back out
 *   drag     the leading edge arrives first and the tail catches up, so each
 *            piece stretches like a drop instead of sliding as a block
 *   stretch  squash & stretch along the travel direction, from velocity
 *   wobble   liquid ripples along the outline, peaking mid-flight
 *   goo      liquid-metal melt where pieces meet (an SVG filter the engine
 *            drives — see LogoMorph; never on at rest or while holding)
 *
 * Blends are called 8 pieces × 128 points per frame, in order k = 0…127 per
 * piece, so per-piece values are prepared on k === 0 and nothing allocates.
 * Because of that per-piece scratch, a blend must only be called by the
 * engine's render loop (one piece at a time), never re-entrantly.
 */

/** Same signature as MorphBehavior.blend, so any of these can be a behaviour's `blend`. */
export type BlendFn = (s: unknown, f: PieceFrame, lx: number, ly: number, tx: number, ty: number, k: number, out: Vec) => void;

/** Logo centre (midpoint of the arcs' bounding box) — matches scripts/icons/morph-kit.mjs. */
export const CENTER: readonly [number, number] = [667, 281.5];
/** Orbits run on an ellipse this flat so swirling pieces stay inside the 1341×595 viewBox. */
const KY = 0.44;
const TAU = Math.PI * 2;
// Per ring, outermost (0) to innermost (3). A vortex spins fastest at its
// core; the long-travelling rim flows (drag) instead of spinning.
const RING_SWIRL = [0.2, 0.45, 0.75, 1];
const RING_DRAG = [1, 0.8, 0.5, 0.25];

/**
 * The engine default, "bloom": everything implodes toward the centre — the
 * core twisting as it goes, the pieces fusing into one bold mass — then bursts
 * out into the new shape and overshoots. Symmetric, so the in-betweens read as
 * emblems rather than debris.
 */
export const DEFAULT_FX: Readonly<Required<FxConfig>> = {
  intensity: 1,
  swirl: 0.12,
  pull: 0.65,
  wobble: 0.25,
  drag: 0.2,
  stretch: 0.4,
  goo: 0.55,
  hang: 0.6,
  out: 0.8,
};

/** Named starting points; spread one into a behaviour's `fx`, e.g. `fx: { ...FX_PRESETS.vortex, goo: 0 }`. */
export const FX_PRESETS = {
  /** The default: implode, twist, fuse, burst. */
  bloom: DEFAULT_FX,
  /** A real whirlpool: the core whips round, the rim follows. */
  vortex: { swirl: 0.3, pull: 0.3, wobble: 0.3, drag: 0.3, stretch: 0.5, goo: 0.45 },
  /** No spin: pieces pour across as liquid, leading edge first. */
  liquid: { swirl: 0, pull: 0.15, wobble: 0.9, drag: 0.6, stretch: 0.3, goo: 0.8 },
  /** Near-literal travel with a little life. */
  calm: { swirl: 0, pull: 0.15, wobble: 0, drag: 0.15, stretch: 0.3, goo: 0 },
} satisfies Record<string, FxConfig>;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 0 at both ends, 1 mid-flight; 0 outside 0..1 so overshoot is clean. */
export const bump = (p: number) => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p));

/** Plain straight lerp — the old literal travel. */
export const lerp: BlendFn = (_s, f, lx, ly, tx, ty, _k, out) => {
  out[0] = lx + (tx - lx) * f.p;
  out[1] = ly + (ty - ly) * f.p;
};

// ---- outline stats (cached per static outline) ---------------------------

/** [centroid x, centroid y, max radius from centroid] */
const statsCache = new WeakMap<readonly number[], Float64Array>();
export function outlineStats(pts: readonly number[]) {
  let s = statsCache.get(pts);
  if (s) return s;
  let x = 0;
  let y = 0;
  const n = pts.length / 2;
  for (let k = 0; k < pts.length; k += 2) {
    x += pts[k];
    y += pts[k + 1];
  }
  x /= n;
  y /= n;
  let r = 0;
  for (let k = 0; k < pts.length; k += 2) r = Math.max(r, Math.hypot(pts[k] - x, pts[k + 1] - y));
  s = new Float64Array([x, y, r || 1]);
  statsCache.set(pts, s);
  return s;
}

/** Mid-flight strength for goo etc.: how far between the ends piece progress `p` is. */
export const transit = bump;

export function resolveFx(config: FxConfig | undefined): Required<FxConfig> {
  return { ...DEFAULT_FX, ...config };
}

/**
 * Build a blend from transit effects. `createBlend()` is the engine default;
 * pass overrides to tune it. Safe to share between morphs and logo instances.
 */
export function createBlend(config?: FxConfig): BlendFn {
  const c = resolveFx(config);

  // Per-piece values, set on k === 0.
  let p = 0;
  let ax = 0;
  let ay = 0;
  let bx = 0;
  let by = 0;
  let r0 = 0;
  let r1 = 0;
  let a0 = 0;
  let da = 0;
  let swirl = 0;
  let hang = 0;
  let pull = 0;
  let drag = 0;
  let wobble = 0;
  let dirx = 0;
  let diry = 0;
  let invR = 0;
  let sAlong = 1;
  let sPerp = 1;
  let sx = 1;
  let sy = 0;
  let phase = 0;
  let n = 128;
  let logo: readonly number[] = [];
  let target: readonly number[] = [];

  /** Centroid of the piece at progress q, written to out. */
  const centre = (q: number, e: number, out: Vec) => {
    const a = a0 + da * q + swirl * e;
    const r = (r0 + (r1 - r0) * q) * (1 - pull * e);
    out[0] = CENTER[0] + r * Math.cos(a);
    out[1] = CENTER[1] + r * Math.sin(a) * KY;
  };
  const cA: Vec = [0, 0];
  const cB: Vec = [0, 0];

  function setup(f: PieceFrame) {
    p = f.p;
    logo = f.logo;
    target = f.piece.pts;
    n = target.length >> 1;
    const outMix = 1 + (c.out - 1) * f.leave;
    const m = c.intensity * outMix;
    const L = outlineStats(logo);
    const T = outlineStats(target);
    ax = L[0];
    ay = L[1];
    bx = T[0];
    by = T[1];
    invR = 1 / L[2];

    // Centroid path: polar around the logo centre on a flattened ellipse.
    const ux0 = ax - CENTER[0];
    const uy0 = (ay - CENTER[1]) / KY;
    const ux1 = bx - CENTER[0];
    const uy1 = (by - CENTER[1]) / KY;
    r0 = Math.hypot(ux0, uy0);
    r1 = Math.hypot(ux1, uy1);
    a0 = Math.atan2(uy0, ux0);
    // Shortest way round; a piece crossing to the far side goes clockwise,
    // the same way the swirl turns.
    da = Math.atan2(uy1, ux1) - a0;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    if (da < -0.85 * Math.PI) da += TAU;

    const ring = f.i >> 1;
    // Every piece turns clockwise: the swirl is point-symmetric, like a record spinning.
    swirl = c.swirl * m * TAU * RING_SWIRL[ring];
    pull = clamp01(c.pull * m);
    hang = Math.min(0.9, c.hang * outMix);
    drag = Math.min(0.9, c.drag * m * RING_DRAG[ring]);
    wobble = c.wobble * m * 11;

    // Drag axis: logo centroid → target centroid.
    const tx = bx - ax;
    const ty = by - ay;
    const tl = Math.hypot(tx, ty);
    dirx = tl > 1 ? tx / tl : 0;
    diry = tl > 1 ? ty / tl : 0;
    if (tl <= 1) drag = 0;

    // Squash & stretch along the path tangent, scaled by speed.
    sAlong = 1;
    sPerp = 1;
    if (c.stretch > 0 && f.v !== 0) {
      const q = clamp01(p);
      centre(q - 0.01, bump(q - 0.01), cA);
      centre(q + 0.01, bump(q + 0.01), cB);
      const gx = cB[0] - cA[0];
      const gy = cB[1] - cA[1];
      const gl = Math.hypot(gx, gy);
      if (gl > 1e-6) {
        const speed = (gl / 0.02) * Math.abs(f.v); // units per second
        const s = Math.min(0.55, (c.stretch * m * speed) / 9000);
        sAlong = 1 + s;
        sPerp = 1 / Math.sqrt(1 + s);
        sx = gx / gl;
        sy = gy / gl;
      }
    }
    phase = f.t * 9 + f.i * 1.7;
  }

  const cur: Vec = [0, 0];

  return (_s, f, lx, ly, tx, ty, k, out) => {
    if (k === 0) setup(f);

    // Per-point progress: the leading edge runs ahead, the tail lags.
    let q = p;
    if (drag > 0 && p > 0 && p < 1) {
      const d = 0.5 - ((lx - ax) * dirx + (ly - ay) * diry) * invR * 0.5; // 0 = front, 1 = back
      q = clamp01((p - drag * clamp01(d)) / (1 - drag));
    }
    // Hang time: launch and land fast, linger mid-flight where the in-betweens live.
    if (hang > 0 && q > 0 && q < 1) q += (hang * Math.sin(TAU * q)) / TAU;
    const e = bump(q);

    centre(q, e, cur);
    // Local outline offset, morphing shape, turning with the orbit.
    const olx = lx - ax;
    const oly = ly - ay;
    let ox = olx + (tx - bx - olx) * q;
    let oy = oly + (ty - by - oly) * q;
    if (swirl !== 0 && e > 0) {
      const a = swirl * e;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      const rx = ox * cs - oy * sn;
      oy = ox * sn + oy * cs;
      ox = rx;
    }
    if (sAlong !== 1) {
      const al = ox * sx + oy * sy;
      const px = ox - al * sx;
      const py = oy - al * sy;
      ox = al * sx * sAlong + px * sPerp;
      oy = al * sy * sAlong + py * sPerp;
    }
    let x = cur[0] + ox;
    let y = cur[1] + oy;

    // Liquid ripple along the outline normal (from the static neighbours).
    if (wobble > 0 && e > 0) {
      const k0 = ((k + n - 1) % n) * 2;
      const k1 = ((k + 1) % n) * 2;
      const nx0 = logo[k1 + 1] - logo[k0 + 1];
      const ny0 = logo[k0] - logo[k1];
      const nx1 = target[k1 + 1] - target[k0 + 1];
      const ny1 = target[k0] - target[k1];
      const nx = nx0 + (nx1 - nx0) * q;
      const ny = ny0 + (ny1 - ny0) * q;
      const nl = Math.hypot(nx, ny);
      if (nl > 1e-6) {
        const u = (k * TAU) / n;
        const w = wobble * e * (0.6 * Math.sin(3 * u + phase) + 0.4 * Math.sin(5 * u - phase * 1.3));
        x += (nx / nl) * w;
        y += (ny / nl) * w;
      }
    }
    out[0] = x;
    out[1] = y;
  };
}
