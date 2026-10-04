/**
 * VCEEZY icon geometry — the primitives every icon is built from.
 *
 * The rule the logo sets: lines are swelled brush strokes, heaviest at the apex
 * and tapering to a point at the ends. Every primitive here follows it:
 *
 *   lune     — the logo crescent: two elliptical arcs sharing tips
 *   wedge    — a straight stroke that tapers from one end to the other
 *   lens     — a straight stroke that swells in the middle (two wedges)
 *   comet    — a curved stroke that tapers along its length (for motion)
 *   ring     — an eccentric ring: weight drifts to one side, like a brush
 *
 * All shapes are emitted clockwise; holes counter-clockwise. Icons render each
 * primitive as its own <path> with fill-rule="evenodd".
 */

const r2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? "0" : String(v);
};
const pt = (p) => `${r2(p[0])} ${r2(p[1])}`;
const rad = (deg) => (deg * Math.PI) / 180;

/** Rotate point p by deg around c. */
export function rot(p, deg, c = [12, 12]) {
  const a = rad(deg);
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

/**
 * The logo crescent.
 * @param c     centre of the ellipse family (the "signal source")
 * @param r     outward radius (along `angle`)
 * @param s     spread radius (perpendicular to `angle`)
 * @param t     thickness at the apex
 * @param phi   half-sweep in degrees, ≤ 90 (90 = half-moon)
 * @param angle direction the crescent faces, degrees (0 = right, 90 = down)
 */
export function lune({ c = [12, 12], r, s, t, phi, angle = 0 }) {
  const cphi = Math.cos(rad(phi));
  const sphi = Math.sin(rad(phi));
  // Inner arc keeps the same spread, shares the tips, and its apex sits t
  // inside the outer apex. Solving those constraints gives its radius.
  const a = r - t / (1 - cphi);
  if (a <= 0) throw new Error(`lune: thickness ${t} too large for r=${r} phi=${phi}`);

  const th = rad(angle);
  const map = ([u, v]) => [
    c[0] + u * Math.cos(th) - v * Math.sin(th),
    c[1] + u * Math.sin(th) + v * Math.cos(th),
  ];
  const tipA = map([r * cphi, -s * sphi]);
  const tipB = map([r * cphi, s * sphi]);
  return (
    `M${pt(tipA)}` +
    `A${r2(r)} ${r2(s)} ${r2(angle)} 0 1 ${pt(tipB)}` +
    `A${r2(a)} ${r2(s)} ${r2(angle)} 0 0 ${pt(tipA)}Z`
  );
}

/** Mirrored pair of crescents (one facing `angle`, one facing `angle + 180`). */
export function lunePair(opts) {
  const angle = opts.angle ?? 0;
  return [lune({ ...opts, angle }), lune({ ...opts, angle: angle + 180 })];
}

/**
 * Straight stroke from p1 (width w1) to p2 (width w2), round caps.
 * Exact tangent hull of two circles.
 */
export function wedge(p1, w1, p2, w2) {
  const ra = w1 / 2;
  const rb = w2 / 2;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const off = Math.acos((ra - rb) / d);
  const at = (p, r, ang) => [p[0] + r * Math.cos(ang), p[1] + r * Math.sin(ang)];
  const a1 = at(p1, ra, base + off);
  const a2 = at(p1, ra, base - off);
  const b1 = at(p2, rb, base + off);
  const b2 = at(p2, rb, base - off);
  // Clockwise on screen: p1 side -> along one tangent -> round p2 -> back.
  const largeA = ra > rb ? 1 : 0;
  const largeB = rb > ra ? 1 : 0;
  return (
    `M${pt(a2)}L${pt(b2)}` +
    `A${r2(rb)} ${r2(rb)} 0 ${largeB} 1 ${pt(b1)}` +
    `L${pt(a1)}` +
    `A${r2(ra)} ${r2(ra)} 0 ${largeA} 1 ${pt(a2)}Z`
  );
}

/** Stroke that swells in the middle and tapers at both ends. */
export function lens(p1, p2, w, tip = 0.8) {
  const m = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  return [wedge(m, w, p1, tip), wedge(m, w, p2, tip)];
}

/** Full circle, clockwise (or counter-clockwise for holes). */
export function circle(c, r, ccw = false) {
  const sweep = ccw ? 0 : 1;
  return (
    `M${r2(c[0] - r)} ${r2(c[1])}` +
    `A${r2(r)} ${r2(r)} 0 1 ${sweep} ${r2(c[0] + r)} ${r2(c[1])}` +
    `A${r2(r)} ${r2(r)} 0 1 ${sweep} ${r2(c[0] - r)} ${r2(c[1])}Z`
  );
}

/** Eccentric ring: hole shifted by `off`, so weight gathers on the far side. */
export function ring(c, R, r, off = [0, 0]) {
  return circle(c, R) + circle([c[0] + off[0], c[1] + off[1]], r, true);
}

/** Polygon with rounded corners (quadratic corners), clockwise as given. */
export function roundedPolygon(points, radius, reverse = false) {
  const pts = reverse ? [...points].reverse() : points;
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const toPrev = [prev[0] - cur[0], prev[1] - cur[1]];
    const toNext = [next[0] - cur[0], next[1] - cur[1]];
    const lp = Math.hypot(...toPrev);
    const ln = Math.hypot(...toNext);
    const rr = Math.min(radius, lp / 2, ln / 2);
    const a = [cur[0] + (toPrev[0] / lp) * rr, cur[1] + (toPrev[1] / lp) * rr];
    const b = [cur[0] + (toNext[0] / ln) * rr, cur[1] + (toNext[1] / ln) * rr];
    d += `${i === 0 ? "M" : "L"}${pt(a)}Q${pt(cur)} ${pt(b)}`;
  }
  return d + "Z";
}

/** Rounded rectangle, clockwise (or counter-clockwise for holes). */
export function rrect(x, y, w, h, r, ccw = false) {
  r = Math.min(r, w / 2, h / 2);
  const s = ccw ? 0 : 1;
  if (!ccw) {
    return (
      `M${r2(x + r)} ${r2(y)}H${r2(x + w - r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + w)} ${r2(y + r)}` +
      `V${r2(y + h - r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + w - r)} ${r2(y + h)}` +
      `H${r2(x + r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x)} ${r2(y + h - r)}` +
      `V${r2(y + r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + r)} ${r2(y)}Z`
    );
  }
  return (
    `M${r2(x + r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x)} ${r2(y + r)}` +
    `V${r2(y + h - r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + r)} ${r2(y + h)}` +
    `H${r2(x + w - r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + w)} ${r2(y + h - r)}` +
    `V${r2(y + r)}A${r2(r)} ${r2(r)} 0 0 ${s} ${r2(x + w - r)} ${r2(y)}Z`
  );
}

/**
 * Eccentric rounded-rect ring. `t` is the base wall; `off` shifts the hole so
 * walls on one side read heavier, matching the brush feel of the rings.
 */
export function rrectRing(x, y, w, h, r, t, off = [0, 0]) {
  return (
    rrect(x, y, w, h, r) +
    rrect(x + t + off[0], y + t + off[1], w - 2 * t, h - 2 * t, Math.max(r - t, 0.4), true)
  );
}

/** Catmull-Rom through points -> cubic Bézier segments (no leading M). */
function smooth(points) {
  let d = "";
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}

/**
 * Curved stroke along a circular arc from a0 to a1 (degrees, clockwise on
 * screen), width easing from w0 to w1. Round caps.
 */
export function comet(c, R, a0, a1, w0, w1, steps = 10) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const ang = rad(a0 + (a1 - a0) * k);
    // ease-in on width so the stroke gathers weight late, like a brush
    const w = w0 + (w1 - w0) * k * k * (3 - 2 * k);
    outer.push([c[0] + (R + w / 2) * Math.cos(ang), c[1] + (R + w / 2) * Math.sin(ang)]);
    inner.push([c[0] + (R - w / 2) * Math.cos(ang), c[1] + (R - w / 2) * Math.sin(ang)]);
  }
  const innerRev = inner.reverse();
  return (
    `M${pt(outer[0])}` +
    smooth(outer) +
    `A${r2(w1 / 2)} ${r2(w1 / 2)} 0 0 1 ${pt(innerRev[0])}` +
    smooth(innerRev) +
    `A${r2(w0 / 2)} ${r2(w0 / 2)} 0 0 1 ${pt(outer[0])}Z`
  );
}

/** Rounded arrowhead whose tip sits at `tip`, pointing along `deg`. */
export function arrowhead(tip, deg, len, width, radius = 0.6) {
  const back = [tip[0] - len, tip[1]];
  const pts = [
    tip,
    [back[0], back[1] + width / 2],
    [back[0], back[1] - width / 2],
  ].map((p) => rot(p, deg, tip));
  return roundedPolygon(pts, radius);
}
