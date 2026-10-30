import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER, transit } from "./fx";
import type { Vec } from "./types";

/**
 * Rows of round dots — the runtime half of scripts/icons/morphs/dots.mjs,
 * shared by the waveform and the bass.
 *
 * A piece's rest outline is a row of dots on the centre line joined by
 * zero-width seams. Each frame a behaviour poses every dot (where its centre
 * is, how much it swells, how far it stretches into a capsule sideways or
 * upright) and `placeDot` maps each rest point onto that pose: a dot point
 * scales about its dot's centre, then its half moves out by the stretch, so
 * the caps keep their exact round shape and the sides become the straight
 * edges between them. Seam points ride with their nearest dot and stay on CY,
 * so the seams keep zero area at every frame.
 *
 * The build step resamples and rotates the outline, so which dot and which
 * half a rest point belongs to is worked out once here. Even resampling cuts
 * the corner where a seam meets a dot, leaving the seam's last point a little
 * way off the dot; once the dot stretches, the edge from that point to the
 * cap would lean out into a hairline. So the seam point next to a dot is moved
 * onto the dot's edge, where the stretched dot's straight side passes through it.
 */

const CY = CENTER[1];

export interface DotRow {
  /** Rest dot centres (x), left → right. */
  x: readonly number[];
  /** Rest dot radius. */
  r: number;
  /** Which dot each rest point belongs to. */
  of: Uint8Array;
  /** Which way each rest point moves as its dot stretches upright: −1 top half, 1 bottom half, 0 stays on CY. */
  dir: Int8Array;
  /** ...and as it stretches sideways: −1 left half, 1 right half, 0 on the dot's vertical. */
  side: Int8Array;
  /** Rest x of each point (seam points next to a dot moved onto its edge). */
  rx: Float64Array;
}

/** A live pose for a piece's dots, by dot (left → right). */
export interface DotPose {
  /** Centre x. */
  x: Float64Array;
  /** Swell (× the rest size). */
  s: Float64Array;
  /** How far each half moves out sideways (a dash) and upright (a bar). */
  w: Float64Array;
  h: Float64Array;
}

export const dotPose = (n: number): DotPose => ({
  x: new Float64Array(n),
  s: new Float64Array(n).fill(1),
  w: new Float64Array(n),
  h: new Float64Array(n),
});

/** A number from a piece's meta, or a clear error if the build is stale. */
export function need(m: MorphMeta | undefined, key: string, morph: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`${morph}: piece meta is missing "${key}" — run npm run icons`);
  return v;
}
/** A list from a piece's meta, or a clear error if the build is stale. */
export function needList(m: MorphMeta | undefined, key: string, morph: string): readonly number[] {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`${morph}: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

const cache = new WeakMap<MorphPiece, DotRow>();

/** The dot row of a piece whose meta carries its dot centres (`dots`) and radius (`r`). Built once per piece. */
export function dotRow(piece: MorphPiece, morph: string): DotRow {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const x = needList(m, "dots", morph);
  const r = need(m, "r", morph);
  const pts = piece.pts;
  const n = pts.length >> 1;
  d = { x, r, of: new Uint8Array(n), dir: new Int8Array(n), side: new Int8Array(n), rx: new Float64Array(n) };
  for (let k = 0; k < n; k++) {
    const px = pts[2 * k];
    const dy = pts[2 * k + 1] - CY;
    let j = 0;
    for (let b = 1; b < x.length; b++) if (Math.abs(px - x[b]) < Math.abs(px - x[j])) j = b;
    d.of[k] = j;
    // the build rounds to 0.1, so anything closer than that is on the line
    d.dir[k] = dy < -0.05 ? -1 : dy > 0.05 ? 1 : 0;
    d.side[k] = px < x[j] - 0.05 ? -1 : px > x[j] + 0.05 ? 1 : 0;
    d.rx[k] = px;
  }
  for (let k = 0; k < n; k++) {
    if (d.dir[k] || (!d.dir[(k + 1) % n] && !d.dir[(k + n - 1) % n])) continue;
    const c = x[d.of[k]];
    d.rx[k] = c + Math.sign(d.rx[k] - c) * r;
  }
  cache.set(piece, d);
  return d;
}

/** Live position of rest point k (rest y) of `row` in `pose`. */
export function placeDot(row: DotRow, pose: DotPose, k: number, y: number, out: Vec) {
  const j = row.of[k];
  const s = pose.s[j];
  out[0] = pose.x[j] + (row.rx[k] - row.x[j]) * s + row.side[k] * pose.w[j];
  out[1] = CY + (y - CY) * s + row.dir[k] * pose.h[j];
}

/** The engine's goo strength this frame: while anything is in flight it melts every piece, landed or not. */
export function meltOf(progress: readonly number[]) {
  let m = 0;
  for (const p of progress) m = Math.max(m, transit(p));
  return m;
}

/**
 * While the melt is on, dots swell by up to this much (× their size) into
 * beads so it can't erase them; a dot sheds the swell as it stretches, over
 * about BEAD_H of travel, so a standing bar stays thin.
 */
const BEAD = 1;
const BEAD_H = 20;
export const bead = (melt: number, stretch: number) => 1 + BEAD * melt * Math.exp(-stretch / BEAD_H);
