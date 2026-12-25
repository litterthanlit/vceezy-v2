/** Outline helpers for the sound icons. Units: a 270 × 250 field centred on 0,0, y down. */

export type Point = readonly [x: number, y: number];
export type Outline = readonly Point[];

/** Every body has the same number of points, and so does every hole, so any one can become any other. */
export const BODY_POINTS = 260;
export const HOLE_POINTS = 108;

/** Resample a closed outline to `count` evenly spaced points. */
function resample(points: Outline, count: number): Point[] {
  const m = points.length;
  const length = [0];
  for (let i = 1; i <= m; i++) {
    const a = points[i - 1];
    const b = points[i % m];
    length.push(length[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const out: Point[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const at = (length[m] * k) / count;
    while (length[j] < at) j++;
    const u = (at - length[j - 1]) / (length[j] - length[j - 1] || 1);
    const a = points[j - 1];
    const b = points[j % m];
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}

/** x, y, corner softness, and how far the edge after it bows outward. */
export type Corner = readonly [x: number, y: number, soft: number, bow?: number];

/** A hand-cut polygon: soft corners, edges that are never quite straight. */
export function cut(corners: readonly Corner[], count = HOLE_POINTS): Point[] {
  const m = corners.length;
  const toward = (a: Corner, b: Corner, reach: number): Point => {
    const t = Math.min(reach / Math.hypot(b[0] - a[0], b[1] - a[1]), 0.48);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const out: Point[] = [];
  corners.forEach((a, i) => {
    const soft = a[2] * 1.35;
    const next = corners[(i + 1) % m];
    const start = toward(a, corners[(i + m - 1) % m], soft);
    const end = toward(a, next, soft);
    const edge = toward(next, a, next[2] * 1.35);
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      out.push([p * start[0] + q * a[0] + r * end[0], p * start[1] + q * a[1] + r * end[1]]);
    }
    const [dx, dy] = [edge[0] - end[0], edge[1] - end[1]];
    const d = Math.hypot(dx, dy) || 1;
    // Short edges bow less, or the bow shows up as a bump.
    const bow = (a[3] ?? 0) * Math.min(1, d / 80);
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const lift = bow * Math.sin(Math.PI * t) ** 2;
      out.push([end[0] + dx * t + (dy / d) * lift, end[1] + dy * t - (dx / d) * lift]);
    }
  });
  return resample(out, count);
}

/** A flowing closed curve through hand-placed points. */
export function flow(points: Outline, count = HOLE_POINTS): Point[] {
  const m = points.length;
  const out: Point[] = [];
  for (let i = 0; i < m; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + m) % m]);
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      const on = (j: 0 | 1) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([on(0), on(1)]);
    }
  }
  return resample(out, count);
}

/** A circle cut by hand: about 1% out of true. */
export function round(x: number, y: number, radius: number, count = HOLE_POINTS): Point[] {
  return Array.from({ length: count }, (_, i): Point => {
    const t = (i / count) * 2 * Math.PI;
    const r = radius * (1 + 0.014 * Math.cos(2 * t + 0.7) + 0.01 * Math.cos(3 * t + x));
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });
}

/** A tapered crescent like the logo's: heavy in the middle, thin at both tips. Angles in radians. */
export function crescent(x: number, y: number, radius: number, facing: number, sweep: number, weight: number): Point[] {
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 30 - 1;
    const a = facing + u * sweep;
    const half = 0.6 + (weight / 2) * Math.max(0, 1 - u * u) ** 0.7;
    outer.push([x + Math.cos(a) * (radius + half), y + Math.sin(a) * (radius + half)]);
    inner.unshift([x + Math.cos(a) * (radius - half), y + Math.sin(a) * (radius - half)]);
  }
  return resample([...outer, ...inner], HOLE_POINTS);
}

/** A cassette hub: a round hole with six teeth. */
export function hub(x: number, y: number, radius: number, turn: number): Point[] {
  return Array.from({ length: HOLE_POINTS }, (_, i): Point => {
    const t = (i / HOLE_POINTS) * 2 * Math.PI;
    const r = radius * (1 - 0.27 * Math.max(0, Math.cos(6 * t)) ** 4);
    return [x + r * Math.cos(t + turn), y + r * Math.sin(t + turn)];
  });
}

export function centre(points: Outline): Point {
  let [x, y] = [0, 0];
  for (const p of points) {
    x += p[0] / points.length;
    y += p[1] / points.length;
  }
  return [x, y];
}

/** Rotate `to`'s starting point so each point has the shortest trip from `from`. */
export function align(from: Outline, to: Outline): Point[] {
  const n = to.length;
  const a = centre(from);
  const b = centre(to);
  let best = 0;
  let least = Infinity;
  for (let offset = 0; offset < n; offset++) {
    let cost = 0;
    for (let i = 0; i < n; i += 4) {
      const q = to[(i + offset) % n];
      cost += (from[i][0] - a[0] - q[0] + b[0]) ** 2 + (from[i][1] - a[1] - q[1] + b[1]) ** 2;
    }
    if (cost < least) {
      least = cost;
      best = offset;
    }
  }
  return to.map((_, i) => to[(i + best) % n]);
}
