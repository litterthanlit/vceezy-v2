// Shared geometry for the "Speaker flanked by the logo's waves" hybrid.
// ((◉)): a front-on round driver flanked by moon-crescent waves.
import { CX, CY, transform, resampleClosed, align, flattenPath, logoPaths } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export const C = [CX, CY];
export const D = Math.PI / 180;
export const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const frac = (x) => x - Math.floor(x);
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;

// ---- waves -----------------------------------------------------------------

/**
 * Moon crescent facing `side` (0 = right, 180 = left): outer edge is the
 * circle R about c from -a..a; inner edge sits T * sin(pi s)^pow inside it,
 * so the weight swells to T in the middle and pinches to points at the tips,
 * like the logo's crescents.
 */
export function moon(R, a, T, side, c = C, steps = 90, pow = 0.75) {
  T = Math.max(T, 0.2);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = side - a + (2 * a * i) / steps;
    pts.push(polar(R, t, c));
  }
  for (let i = steps - 1; i >= 1; i--) {
    const s = i / steps;
    const t = side - a + 2 * a * s;
    pts.push(polar(R - T * Math.sin(Math.PI * s) ** pow, t, c));
  }
  return pts;
}

// ---- driver ----------------------------------------------------------------

/** Ring weight at angle deg: w0 facing `light`, w1 opposite (cosine blend). */
export const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;

const INSET = 2.2;
const seamInset = (da, ov) => (da >= ov ? 0 : 1 - smooth((da - 0.1 * ov) / (0.8 * ov)));

/** Full ring as one self-overlapping brush loop; outer radius R, weight W(deg). */
export function loopRing(R, Wf, start, ov = 16, steps = 360, c = C) {
  const a0 = start - ov / 2;
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((360 + ov) * i) / steps;
    const ins = INSET * seamInset(a - a0, ov);
    out.push(polar(R - ins, a, c));
    inn.push(polar(R - Wf(a) + ins, a, c));
  }
  return [...out, ...inn.reverse()];
}

/** Far intersection of the ray at angle th with a disc (centre radius Rl at angle tl, radius rho). 0 if missed. */
function lugReach(th, Rl, tl, rho) {
  const dl = (th - tl) * D;
  const s = Rl * Math.sin(dl);
  if (Math.abs(s) >= rho) return 0;
  return Rl * Math.cos(dl) + Math.sqrt(rho * rho - s * s);
}

/**
 * Half of a ring (side -1 left, 1 right) running from the top to the bottom,
 * centreline radius Rm, weight w with tips tapering over `tipDeg` toward the
 * top/bottom gap `gapDeg`, and lugs (rounded ears) on its outer edge at the
 * given angles.
 */
export function ringHalf(side, { Rm, w, gapDeg = 3, tipDeg = 40, tipPow = 0.6, lugs = [], lugR = 0, lugRho = 0, fillet = 14, wOuter = null, steps = 200, c = C }) {
  const a0 = side < 0 ? 270 - gapDeg / 2 : -90 + gapDeg / 2;
  const a1 = side < 0 ? 90 + gapDeg / 2 : 90 - gapDeg / 2;
  const span = Math.abs(a1 - a0);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const d = Math.min(i, steps - i) * (span / steps); // degrees from the nearest tip
    const k = tipDeg > 0 ? Math.min(1, d / tipDeg) ** tipPow : 1;
    const wl = (typeof w === "function" ? w(a) : w) * k;
    let ro = Rm + wl / 2;
    for (const tl of lugs) {
      const reach = lugReach(a, lugR, tl, lugRho);
      if (reach > 0) ro = smax(ro, reach, fillet);
    }
    out.push(polar(ro, a, c));
    inn.push(polar(Rm - wl / 2, a, c));
  }
  return [...out, ...inn.reverse()];
}

export const disc = (r, c = C, n = 160) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));

// ---- engine helpers --------------------------------------------------------
export const LOGO = logoPaths().map((d) => resampleClosed(flattenPath(d)));
export const engine = (pieces) => pieces.map((p, i) => align(LOGO[i], resampleClosed(p.outline)));

// ---- transit helpers ---------------------------------------------------------
export function correspond(a, b) {
  const n = a.length;
  let best = Infinity;
  let res = b;
  for (const cand of [b, [...b].reverse()]) {
    for (let s = 0; s < n; s++) {
      let sum = 0;
      for (let k = 0; k < n && sum < best; k++) {
        const q = cand[(k + s) % n];
        sum += (q[0] - a[k][0]) ** 2 + (q[1] - a[k][1]) ** 2;
      }
      if (sum < best) {
        best = sum;
        res = cand.map((_, k) => cand[(k + s) % n]);
      }
    }
  }
  return res;
}

export function polarOf(pts, c = C) {
  let prev = null;
  return pts.map(([x, y]) => {
    let t = Math.atan2(y - c[1], x - c[0]) / D;
    if (prev !== null) t = prev + wrap180(t - prev);
    prev = t;
    return [Math.hypot(x - c[0], y - c[1]), t];
  });
}

/** Polar morph a -> b (same indexing): radii and unwrapped angles interpolate. */
export function polarMorph(a, b, c = C) {
  const pa = polarOf(a, c);
  const pb = polarOf(b, c);
  const mid = a.length >> 1;
  const off = Math.round((pb[mid][1] - pa[mid][1] - wrap180(pb[mid][1] - pa[mid][1])) / 360) * 360;
  return (g) => pa.map(([ra, ta], k) => polar(ra + (pb[k][0] - ra) * g, ta + (pb[k][1] - off - ta) * g, c));
}

export const centroid = (pts) => pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
export { transform, CX, CY };

/**
 * Crescent with its own curvature: apex (outer edge on the axis) at distance
 * X from c toward `side`, outer edge a circle of radius rho (centred X - rho
 * from c), spanning ±a on that circle; inner edge T * sin(pi s)^pow inside.
 */
export function crescent(X, rho, a, T, side, c = C, steps = 90, pow = 0.75) {
  const k = [c[0] + (X - rho) * Math.cos(side * D), c[1] + (X - rho) * Math.sin(side * D)];
  return moon(rho, a, T, side, k, steps, pow);
}

/**
 * Half ring whose two halves overlap seamlessly: runs `over`° past each pole
 * and tapers to a point under the other half (no visible tip).
 */
export function ringHalfSeamless(side, { Rm, w, over = 14, lugs = [], lugR = 0, lugRho = 0, fillet = 14, steps = 220, c = C }) {
  const a0 = side < 0 ? 270 + over : -90 - over;
  const a1 = side < 0 ? 90 - over : 90 + over;
  const span = Math.abs(a1 - a0);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const d = Math.min(i, steps - i) * (span / steps);
    const k = Math.min(1, d / over) ** 0.5; // full weight from the pole on; the taper hides inside the other half
    const wl = (typeof w === "function" ? w(a) : w) * k;
    let ro = Rm + wl / 2;
    for (const tl of lugs) {
      const reach = lugReachX(a, lugR, tl, lugRho);
      if (reach > 0) ro = smaxX(ro, reach, fillet);
    }
    out.push(polar(ro, a, c));
    inn.push(polar(Rm - wl / 2, a, c));
  }
  return [...out, ...inn.reverse()];
}
const smaxX = (a, b, k) => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;
function lugReachX(th, Rl, tl, rho) {
  const dl = (th - tl) * D;
  const s = Rl * Math.sin(dl);
  if (Math.abs(s) >= rho) return 0;
  return Rl * Math.cos(dl) + Math.sqrt(rho * rho - s * s);
}
