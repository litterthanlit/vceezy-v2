/**
 * Morph kit — shared geometry for logo morph targets.
 *
 * Coordinates are the logo's own space: viewBox 0 0 1341 595, arcs centred
 * on (CX, CY). Every outline is a closed list of [x, y] points; the builder
 * resamples it to N points and aligns it to its logo crescent, so a target
 * piece can be drawn with any number of points in any direction.
 *
 * Piece order everywhere is the logo SVG's: [L0, R0, L1, R1, L2, R2, L3, R3]
 * (L0/R0 = outermost pair, L3/R3 = innermost pair).
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const N = 128;

// ---- logo sampling --------------------------------------------------------

/** Parse an absolute M/L/C/Z path into a dense polyline. */
export function flattenPath(d) {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  const pts = [];
  let i = 0;
  let cur = [0, 0];
  let cmd = "";
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLCZ]/i.test(tokens[i])) cmd = tokens[i++];
    if (cmd === "M") {
      cur = [num(), num()];
      pts.push(cur);
      cmd = "L"; // implicit lineto after moveto
    } else if (cmd === "L") {
      const p = [num(), num()];
      for (let k = 1; k <= 24; k++) pts.push([cur[0] + ((p[0] - cur[0]) * k) / 24, cur[1] + ((p[1] - cur[1]) * k) / 24]);
      cur = p;
    } else if (cmd === "C") {
      const c1 = [num(), num()];
      const c2 = [num(), num()];
      const p = [num(), num()];
      for (let k = 1; k <= 48; k++) {
        const t = k / 48;
        const u = 1 - t;
        pts.push([
          u * u * u * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p[0],
          u * u * u * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p[1],
        ]);
      }
      cur = p;
    } else if (cmd === "Z") {
      // closing segment is handled by treating the outline as a loop
    } else {
      throw new Error(`unsupported path command ${cmd}`);
    }
  }
  return pts;
}

/** Resample a closed polyline to n points evenly spaced by arc length. */
export function resampleClosed(poly, n = N) {
  const loop = [...poly, poly[0]];
  const cum = [0];
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = cum[cum.length - 1];
  const out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (cum[j] < target) j++;
    const seg = cum[j] - cum[j - 1] || 1;
    const t = (target - cum[j - 1]) / seg;
    out.push([loop[j - 1][0] + (loop[j][0] - loop[j - 1][0]) * t, loop[j - 1][1] + (loop[j][1] - loop[j - 1][1]) * t]);
  }
  return out;
}

export const signedArea = (pts) => pts.reduce((a, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return a + p[0] * q[1] - q[0] * p[1];
}, 0) / 2;

/** Rotate/reverse `pts` so point k lines up with ref[k] (least total travel). */
export function align(ref, pts) {
  let cand = pts;
  if (Math.sign(signedArea(ref)) !== Math.sign(signedArea(pts))) cand = [...pts].reverse();
  let best = Infinity;
  let bestShift = 0;
  for (let s = 0; s < cand.length; s++) {
    let sum = 0;
    for (let k = 0; k < cand.length; k++) {
      const p = cand[(k + s) % cand.length];
      sum += (p[0] - ref[k][0]) ** 2 + (p[1] - ref[k][1]) ** 2;
    }
    if (sum < best) {
      best = sum;
      bestShift = s;
    }
  }
  return cand.map((_, k) => cand[(k + bestShift) % cand.length]);
}

// ---- brush strokes in logo space -----------------------------------------

/**
 * Outline of a stroke along an open centreline whose width follows
 * `width(s)` for s in [0, 1] of its length. Width 0 at an end = pointed tip,
 * which is how every logo crescent ends.
 */
export function brush(centre, width) {
  const cum = [0];
  for (let i = 1; i < centre.length; i++) cum.push(cum[i - 1] + Math.hypot(centre[i][0] - centre[i - 1][0], centre[i][1] - centre[i - 1][1]));
  const total = cum[cum.length - 1];
  const left = [];
  const right = [];
  centre.forEach((p, i) => {
    const a = centre[Math.max(i - 1, 0)];
    const b = centre[Math.min(i + 1, centre.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const w = width(cum[i] / total) / 2;
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...left, ...right.reverse()];
}

/** Swell profile: 0 at both ends, `max` in the middle, logo-like taper. */
export const swell = (max, min = 0, power = 0.7) => (s) => min + (max - min) * Math.sin(Math.PI * s) ** power;

export const line = (a, b, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]);

/** Points along a circular arc, degrees clockwise on screen (0 = right). */
export const arc = (c, r, a0, a1, steps = 160) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  });

/** Open polyline through corner points with rounded corners of radius r. */
export function roundedPath(points, r, steps = 24) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [p0, p1, p2] = [points[i - 1], points[i], points[i + 1]];
    const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const a = [p1[0] + ((p0[0] - p1[0]) / d0) * r, p1[1] + ((p0[1] - p1[1]) / d0) * r];
    const b = [p1[0] + ((p2[0] - p1[0]) / d2) * r, p1[1] + ((p2[1] - p1[1]) / d2) * r];
    out.push(...line(out[out.length - 1], a, 40).slice(1));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
    }
  }
  out.push(...line(out[out.length - 1], points[points.length - 1], 40).slice(1));
  return out;
}

export const mirrorX = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);

// Logo centre (midpoint of the arcs' bounding box)
export const CX = 667;
export const CY = 281.5;

// Pieces in spatial order left -> right, as indices into the logo order.
// [L0, L1, L2, L3, R3, R2, R1, R0]
export const SPATIAL = [0, 2, 4, 6, 7, 5, 3, 1];


// ---- the logo itself ------------------------------------------------------

const LOGO_SVG = join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), "public/vceezy-logo-vector.svg");

/** The exact logo path strings, in piece order. */
export function logoPaths() {
  const svg = readFileSync(LOGO_SVG, "utf8");
  const exact = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  if (exact.length !== 8) throw new Error(`expected 8 logo paths, found ${exact.length}`);
  return exact;
}

/**
 * Dense outlines of the 8 logo crescents (closed [x, y] lists). Targets can
 * reuse, scale or rotate the real crescents — handy for "logo-inside-shape"
 * designs.
 */
export function logoOutlines() {
  return logoPaths().map((d) => flattenPath(d));
}

/** Translate / scale / rotate an outline around an origin. */
export function transform(pts, { origin = [CX, CY], scale = 1, scaleX = scale, scaleY = scale, rotate = 0, dx = 0, dy = 0 } = {}) {
  const a = (rotate * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, y]) => {
    const u = (x - origin[0]) * scaleX;
    const v = (y - origin[1]) * scaleY;
    return [origin[0] + u * c - v * s + dx, origin[1] + u * s + v * c + dy];
  });
}

/**
 * Exactly n points round a closed outline given as open polylines joined at
 * its corners. Every corner lands on a point, so cut edges stay crisp where
 * resampleClosed would round them off. Use with a piece's `sampled` flag.
 */
export function sampleEdges(edges, n = N) {
  const lengths = edges.map((e) => e.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - e[i][0], p[1] - e[i][1]), 0));
  const total = lengths.reduce((a, b) => a + b, 0);
  const counts = lengths.map((l) => Math.max(1, Math.round((l / total) * n)));
  counts[lengths.indexOf(Math.max(...lengths))] += n - counts.reduce((a, b) => a + b, 0);
  return edges.flatMap((edge, i) => {
    const out = [];
    let j = 1;
    let before = 0;
    for (let k = 0; k < counts[i]; k++) {
      const at = (k / counts[i]) * lengths[i];
      let seg = Math.hypot(edge[j][0] - edge[j - 1][0], edge[j][1] - edge[j - 1][1]);
      while (before + seg < at && j < edge.length - 1) {
        before += seg;
        j++;
        seg = Math.hypot(edge[j][0] - edge[j - 1][0], edge[j][1] - edge[j - 1][1]);
      }
      const t = seg ? (at - before) / seg : 0;
      out.push([edge[j - 1][0] + (edge[j][0] - edge[j - 1][0]) * t, edge[j - 1][1] + (edge[j][1] - edge[j - 1][1]) * t]);
    }
    return out;
  });
}

/** Polyline of f(u) for u from a to b. */
export const curve = (f, a = 0, b = 1, steps = 160) => Array.from({ length: steps + 1 }, (_, i) => f(a + ((b - a) * i) / steps));
