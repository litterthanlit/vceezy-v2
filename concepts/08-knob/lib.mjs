import { CX, CY, brush, arc, line, swell, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
export { CX, CY, brush, arc, line, swell, transform };

/** Flat width profile with short tapered ends (for seamless ring halves). */
export const plateau = (max, tau = 0.06, pow = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** pow;

/** Asymmetric swell: 0 at both ends, peak at s = peak, logo-ish taper. */
export const lean = (max, peak = 0.7, pow = 0.6) => (s) => {
  const u = s < peak ? s / peak : (1 - s) / (1 - peak);
  return max * Math.sin((Math.PI / 2) * Math.max(0, u)) ** pow;
};

/** Width ramp from w0 to w1 with pointed ends (tapered over tau at each end). */
export const ramp = (w0, w1, tau0 = 0.08, tau1 = 0.08, pow = 0.6) => (s) => {
  const base = w0 + (w1 - w0) * s;
  const t = Math.min(1, s / tau0, (1 - s) / tau1);
  return base * Math.max(0, Math.sin((Math.PI / 2) * t)) ** pow;
};

/** Half ring around c facing side (0 right, 180 left), overlapping `over`° past each pole. */
export const halfRing = (c, r, side, over, width) => brush(arc(c, r, side - 90 - over, side + 90 + over, 180), width);

/** Half disc facing side, bulged past the poles so halves overlap. */
export const halfDisc = (c, r, side, over = 6) => arc(c, r, side - 90 - over, side + 90 + over, 120);

/** Point at angle (deg clockwise from right) and radius r from c. */
export const polar = (c, r, a) => [c[0] + r * Math.cos((a * Math.PI) / 180), c[1] + r * Math.sin((a * Math.PI) / 180)];

/** Radial stroke at angle a from r0 to r1 with width profile. */
export const radial = (c, a, r0, r1, width) => brush(line(polar(c, r0, a), polar(c, r1, a), 80), width);

/** Rotate points around c by deg. */
export const rot = (pts, c, deg) => transform(pts, { origin: c, rotate: deg });

/** A tiny closed blob (for "hidden" pieces) at point p. */
export const dot = (p, r = 4) => arc(p, r, 0, 360, 40);

const ease = (t) => t * t * (3 - 2 * t);
/** Transit that twists around c like a knob being cranked: lerp + rotation A·sin(πp). */
export const crankTransit = (c, A = 80, stagger = 0) => (p, a, b, i) => {
  const q = Math.min(1, Math.max(0, (p - stagger * (i / 7)) / (1 - stagger)));
  const e = ease(q);
  const ang = (A * Math.sin(Math.PI * e) * Math.PI) / 180;
  const co = Math.cos(ang);
  const si = Math.sin(ang);
  return a.map(([x, y], k) => {
    const X = x + (b[k][0] - x) * e;
    const Y = y + (b[k][1] - y) * e;
    const u = X - c[0];
    const v = Y - c[1];
    return [c[0] + u * co - v * si, c[1] + u * si + v * co];
  });
};

/**
 * One half of a solid knob disc with a floating capsule-shaped negative slit
 * as the pointer. side = +1 / -1 picks the half (either side of the pointer
 * line). Each half wraps the whole capsule outline except its far straight
 * edge, and the halves overlap in a strip across the slit, so together they
 * read as one solid disc with an enclosed slit from r0 to r1 along `angle`.
 */
export function slitHalf(c, R, angle, side, { r0 = 30, r1 = R - 30, h = 12, eps = 10 } = {}) {
  const a = (angle * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const nx = -uy * side;
  const ny = ux * side;
  const P = (t, n) => [c[0] + ux * t + nx * n, c[1] + uy * t + ny * n];
  const yb = -(h + eps);
  const xRim = Math.sqrt(R * R - yb * yb);
  const pts = [];
  const seg = (p, q, k) => { for (let i = 1; i <= k; i++) pts.push(P(p[0] + (q[0] - p[0]) * (i / k), p[1] + (q[1] - p[1]) * (i / k))); };
  const arcT = (ct, th0, th1, k) => { for (let i = 1; i <= k; i++) { const th = ((th0 + (th1 - th0) * (i / k)) * Math.PI) / 180; pts.push(P(ct + h * Math.cos(th), h * Math.sin(th))); } };
  pts.push(P(xRim, yb));
  seg([xRim, yb], [r1, yb], 12);
  seg([r1, yb], [r1, -h], 3);
  arcT(r1, -90, 90, 16);
  seg([r1, h], [r0, h], 24);
  arcT(r0, 90, 270, 16);
  seg([r0, -h], [r0, yb], 3);
  seg([r0, yb], [-xRim, yb], 16);
  const startA = Math.PI - Math.asin(yb / R);
  const endA = Math.asin(yb / R);
  for (let i = 1; i < 140; i++) {
    const th = startA + (endA - startA) * (i / 140);
    pts.push(P(R * Math.cos(th), R * Math.sin(th)));
  }
  return pts;
}

/**
 * Segmented gauge: N dashes along a (possibly spiral) arc from a0 to a1°,
 * radius r(u) and width w(u) for u in [0,1] across the whole gauge, each dash
 * tapered to points over `tau` of its own length (pow = taper roundness).
 * level in [0,1] fills dashes in order; unlit dashes become dots (dotR).
 * Returns N outlines.
 */
export function gauge(c, { a0 = 135, a1 = 405, n = 6, gap = 7, r = () => 220, w = (u) => 20 + 40 * u, tau = 0.22, pow = 0.6, level = 1, dotR = 8, flare = () => 0 } = {}) {
  const span = (a1 - a0 - gap * (n - 1)) / n;
  const out = [];
  for (let i = 0; i < n; i++) {
    const s0 = a0 + i * (span + gap);
    const lit = Math.min(1, Math.max(0, level * n - i));
    const uMid = (s0 + span / 2 - a0) / (a1 - a0);
    if (lit <= 0.02) {
      out.push(dot(polar(c, r(uMid), s0 + span / 2), dotR));
      continue;
    }
    const s1 = s0 + span * lit;
    const steps = 80;
    const cl = [];
    const ws = [];
    for (let k = 0; k <= steps; k++) {
      const ang = s0 + ((s1 - s0) * k) / steps;
      const u = (ang - a0) / (a1 - a0);
      cl.push(polar(c, r(u) + flare(i, u), ang));
      ws.push(w(u));
    }
    const prof = (s) => {
      const idx = Math.min(steps, Math.max(0, Math.round(s * steps)));
      const t = Math.min(1, s / tau, (1 - s) / tau);
      return ws[idx] * Math.max(0, Math.sin((Math.PI / 2) * t)) ** pow;
    };
    out.push(brush(cl, prof));
  }
  return out;
}

/**
 * Polar transit around c: every point travels along a spiral (angle and
 * radius interpolated about the knob centre), so the logo arcs swirl round
 * the dial into place instead of sliding in straight lines. `extra(i)` adds a
 * per-piece flourish in degrees, peaking mid-flight.
 */
export const polarTransit = (c, { extra = () => 0, stagger = 0, order = (i) => i / 7, linear = () => false, spin = () => 0 } = {}) => (p, a, b, i) => {
  const q = Math.min(1, Math.max(0, (p - stagger * order(i)) / (1 - stagger || 1)));
  const e = q * q * (3 - 2 * q);
  if (linear(i)) {
    // straight lerp plus a spin about c that peaks mid-flight (for pieces that straddle c)
    const sp = ((spin(i) * Math.PI) / 180) * Math.sin(Math.PI * e);
    const co = Math.cos(sp);
    const si = Math.sin(sp);
    return a.map(([x, y], k) => {
      const u = x + (b[k][0] - x) * e - c[0];
      const v = y + (b[k][1] - y) * e - c[1];
      return [c[0] + u * co - v * si, c[1] + u * si + v * co];
    });
  }
  const ang = (pt) => Math.atan2(pt[1] - c[1], pt[0] - c[0]);
  const rad = (pt) => Math.hypot(pt[0] - c[0], pt[1] - c[1]);
  const cen = (pts) => pts.reduce((s, pt) => [s[0] + pt[0] / pts.length, s[1] + pt[1] / pts.length], [0, 0]);
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const dC = wrap(ang(cen(b)) - ang(cen(a)));
  const fl = (extra(i) * Math.PI) / 180 * Math.sin(Math.PI * e);
  return a.map((pa, k) => {
    const pb = b[k];
    const d = dC + wrap(ang(pb) - ang(pa) - dC);
    const th = ang(pa) + d * e + fl;
    const r = rad(pa) + (rad(pb) - rad(pa)) * e;
    return [c[0] + r * Math.cos(th), c[1] + r * Math.sin(th)];
  });
};

export function bbox(pieces) {
  const xs = pieces.flatMap((p) => p.outline.map((q) => q[0]));
  const ys = pieces.flatMap((p) => p.outline.map((q) => q[1]));
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
