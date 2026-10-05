import { CX, CY, N } from "../morph-kit.mjs";

/**
 * Bass: the logo redrawn as a clean speaker icon — ((( ◉ ))).
 *
 * Every stroke is ONE uniform width with fully round caps, like the waveform's
 * bars:
 *   L0 R0, L1 R1, L2 R2  three waves per side: arcs of similar ellipses that
 *                        share one centre per side, which is how the logo's
 *                        own crescents are drawn (their midlines fit ellipses
 *                        with b/a ≈ 0.30 about a point ~197 past the logo
 *                        centre). The apexes are evenly spaced at the logo's
 *                        own radii and every arc spans the same angle, so the
 *                        tips line up on a ray, the rhythm is even and the
 *                        silhouette is the logo's.
 *   L3                   the SURROUND: a full ring (a stroke that runs all
 *                        the way round, its round caps meeting inside the
 *                        band), centred, with the same breathing room to the
 *                        L2/R2 tips as to the cap.
 *   R3                   the DUST CAP: a solid round dot in the middle.
 *
 * Strokes are laid out point by point here (`sampled`), so each round cap gets
 * CAP_PTS points and stays round at any size; the runtime regenerates the same
 * layout from `meta` and maps every point through the live pose (cone
 * excursion, pressure wave, width, span). It checks in development that its
 * layout reproduces these outlines at rest.
 */

const D = Math.PI / 180;

// ---- look ----------------------------------------------------------------

/** Stroke width of every arc and the ring (logo units): ~2px in the 90px navbar. */
const W = 30;
/** Waves: ellipse centre past the logo centre, b/a, apex distances from the centre (inner → outer), half-span (deg of the ellipse's angle). */
const WAVE = { F: 197, K: 0.3, apex: [282, 430, 578], half: 47 };
/** Surround radius (stroke centreline) and dust cap radius. */
const RING = { R: 95 };
const CAP = { r: 34 };
/**
 * The logo's L3 crescent's midline as an ellipse arc (measured): the transit
 * starts the surround as a uniform stroke along it and closes it into the ring.
 */
const PROTO = { F: 199.5, a: 354, b: 104.5, half: 47 };
/** Points on each round cap (excluding the corners, which belong to the edges). */
const CAP_PTS = 14;

// ---- strokes -------------------------------------------------------------

/**
 * Layout of a sampled stroke: per point, [s (0..1 along), ct, sn] — the point
 * sits at centreline(s) + w/2·(ct·tangent + sn·normal), the tangent pointing
 * out of the stroke at a cap. Outer edge s 0 → 1, end cap, inner edge 1 → 0,
 * start cap. Mirrored by the runtime.
 */
function layout() {
  const edge = (N - 2 * CAP_PTS) / 2;
  const out = [];
  for (let i = 0; i < edge; i++) out.push([i / (edge - 1), 0, 1]);
  for (let j = 1; j <= CAP_PTS; j++) {
    const th = (90 - (180 * j) / (CAP_PTS + 1)) * D;
    out.push([1, Math.cos(th), Math.sin(th)]);
  }
  for (let i = edge - 1; i >= 0; i--) out.push([i / (edge - 1), 0, -1]);
  for (let j = 1; j <= CAP_PTS; j++) {
    const th = (-90 + (180 * j) / (CAP_PTS + 1)) * D;
    out.push([0, Math.cos(th), Math.sin(th)]);
  }
  return out;
}

/** A stroke along the ellipse arc (cx, cy, a, b) from mid − half to mid + half (deg). Mirrored by the runtime. */
function strokePoint({ cx, cy, a, b, mid, half, w }, [s, ct, sn]) {
  const f = (mid + (2 * s - 1) * half) * D;
  const c = Math.cos(f);
  const si = Math.sin(f);
  const nl = Math.hypot(b * c, a * si);
  const nx = (b * c) / nl;
  const ny = (a * si) / nl;
  // tangent in the direction of travel, flipped at the start cap so it points out of the stroke
  const dir = s === 0 && ct !== 0 ? -1 : 1;
  const tx = -ny * dir;
  const ty = nx * dir;
  return [cx + a * c + (w / 2) * (ct * tx + sn * nx), cy + b * si + (w / 2) * (ct * ty + sn * ny)];
}

const disc = (r) => Array.from({ length: 360 }, (_, i) => [CX + r * Math.cos(i * D), CY + r * Math.sin(i * D)]);

// ---- pieces ------------------------------------------------------------------------

export default function bass() {
  const lay = layout();
  const wave = (i, side) => {
    const slot = 2 - (i >> 1); // 0 = innermost (L2/R2) … 2 = outermost (L0/R0)
    const a = WAVE.apex[slot] + WAVE.F;
    const st = { cx: CX - side * WAVE.F, cy: CY, a, b: WAVE.K * a, mid: side < 0 ? 180 : 0, half: WAVE.half, w: W };
    return { outline: lay.map((p) => strokePoint(st, p)), sampled: true, origin: [CX, CY], meta: { role: "wave", slot, ...st } };
  };
  const ring = { cx: CX, cy: CY, a: RING.R, b: RING.R, mid: 180, half: 180, w: W };
  const proto = { cx: CX + PROTO.F, cy: CY, a: PROTO.a, b: PROTO.b, mid: 180, half: PROTO.half, w: W };
  return [
    wave(0, -1), // L0
    wave(1, 1), // R0
    wave(2, -1), // L1
    wave(3, 1), // R1
    wave(4, -1), // L2
    wave(5, 1), // R2
    {
      // L3 → the surround; lined up with the logo by where its points start (on the proto arc), so the caps start on L3's tips
      outline: lay.map((p) => strokePoint(ring, p)),
      sampled: true,
      alignBy: () => lay.map((p) => strokePoint(proto, p)),
      origin: [CX, CY],
      meta: { role: "ring", ...ring, proto: [proto.cx, proto.a, proto.b, proto.half] },
    },
    {
      // R3 → the dust cap
      outline: disc(CAP.r),
      origin: [CX, CY],
      meta: { role: "cap", r: CAP.r },
    },
  ];
}
