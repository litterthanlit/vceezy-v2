/**
 * Bass — "Snapped E" (vibrating bass strings), iteration 5.
 *
 * Four bass strings share one nut and one bridge (all their tips line up).
 * G, D and A lie still; the fat E string has just been snapped and leaves
 * four after-images trailing below it, opening like the logo's nested arcs.
 *
 * Transit: the logo turns a quarter-turn clockwise (its waves stand on their
 * side), then every arc stretches flat into a string. After the turn the
 * arcs stack top→bottom as L0 L1 L2 L3 | R3 R2 R1 R0 — the top arcs (convex
 * up) flatten into G, D, A and E, the bottom arcs (convex down) become the
 * E's trail, nested exactly as they were in the logo — so nothing crosses and nothing flips.
 */
import { CX, CY, brush, swell, bent } from "./lib.mjs";

const X0 = 96;
const X1 = 1244;
const Y = { G: 44, D: 106, A: 168, E: 290 };
const W = { G: 22, D: 29, A: 36, E: 44 };
// E exposures, top→bottom: the string itself, then four after-images trailing
// below it — the logo's right-hand arcs, turned on their side. They thin out
// the further they trail.
const EXPO = [
  { amp: 0, w: W.E, pw: 0 }, // the string (string profile)
  { amp: 48, w: 34, pw: 0.7 },
  { amp: 102, w: 29, pw: 0.78 },
  { amp: 162, w: 24, pw: 0.85 },
  { amp: 228, w: 20, pw: 0.9 },
];

/** String profile: pointed tips, smoothstep into a gently swelled body. */
const strW = (max, tau = 0.1, belly = 0.08) => (s) => {
  const t = Math.min(1, s / tau, (1 - s) / tau);
  return max * Math.sqrt(3 * t * t - 2 * t * t * t) * (1 - belly + belly * Math.sin(Math.PI * s));
};

const sine = (a) => (s) => a * Math.sin(Math.PI * s);
const flat = () => 0;
/** Finger pull: a straight-sided V with a softened apex. */
const pluckV = (a, at = 0.6) => (s) => {
  const v = s < at ? s / at : (1 - s) / (1 - at);
  return a * (v - 0.06 * Math.exp(-(((s - at) / 0.05) ** 2)));
};

const string = (y, w, f = flat) => brush(bent([X0, y], [X1, y], f, 200), strW(w));
/** One E exposure at amplitude `amp` (+ shared displacement f), width scaled by ws. */
const exposure = ({ w, pw }, amp, f = flat, ws = 1, asString = false) =>
  brush(
    bent([X0, Y.E], [X1, Y.E], (s) => f(s) + amp * Math.sin(Math.PI * s), 200),
    asString || pw === 0 ? strW((asString ? W.E : w) * (pw === 0 ? 1 : ws), 0.1, 0.16) : swell(w * ws, 0, pw)
  );

// target slot (top→bottom: G D A E Etrail1..4) per logo piece [L0,R0,L1,R1,L2,R2,L3,R3]
const SLOT = [0, 7, 1, 6, 2, 5, 3, 4];
const ORIGIN_Y = [Y.G, Y.D, Y.A, Y.E, Y.E, Y.E, Y.E, Y.E];

function assemble(slots) {
  return SLOT.map((slot, i) => ({ outline: slots[slot], origin: [CX, ORIGIN_Y[slot]], meta: { slot, string: slot < 3 ? "GDA"[slot] : "E" } }));
}

/** amps: the five E exposure amplitudes (top→bottom slots); null = collapsed onto f. */
function frame({ g = flat, d = flat, a = flat, e = flat, amps = EXPO.map((x) => x.amp), ws = 1 } = {}) {
  const collapsed = amps === null;
  return assemble([
    string(Y.G, W.G, g),
    string(Y.D, W.D, d),
    string(Y.A, W.A, a),
    ...EXPO.map((x, j) => exposure(x, collapsed ? 0 : amps[j], e, ws, collapsed)),
  ]);
}

const pieces = () => frame();

function poses() {
  return [
    { label: "rest", pieces: frame({ amps: null }) },
    { label: "pull", pieces: frame({ amps: null, e: pluckV(-84), a: sine(-10) }) },
    { label: "SNAP", pieces: frame({ amps: [34, 92, 152, 206, 252], g: sine(12), d: sine(-18), a: sine(28) }) },
    { label: "rebound", pieces: frame({ amps: [-72, -40, -6, 28, 62], ws: 0.64, g: sine(-10), d: sine(16), a: sine(-30) }) },
  ];
}

// ---- transit: quarter-turn, then unfold ------------------------------------

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeOut = (x) => 1 - (1 - x) ** 3;
const TURN_C = [CX, 290];
const TURN_S = 0.4;

function turned(pts, r) {
  const a = (Math.PI / 2) * r;
  const s = 1 + (TURN_S - 1) * r;
  const cx = CX + (TURN_C[0] - CX) * r;
  const cy = CY + (TURN_C[1] - CY) * r;
  const c = Math.cos(a);
  const n = Math.sin(a);
  return pts.map(([x, y]) => {
    const u = (x - CX) * s;
    const v = (y - CY) * s;
    return [cx + u * c - v * n, cy + u * n + v * c];
  });
}

/** Cyclic shift that best matches the turned logo arc to its string (shape only). */
const shiftCache = new Map();
function bestShift(i, from, to) {
  if (shiftCache.has(i)) return shiftCache.get(i);
  const norm = (pts) => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = Math.max(...xs) - Math.min(...xs) || 1;
    const h = Math.max(...ys) - Math.min(...ys) || 1;
    return pts.map(([x, y]) => [(x - cx) / w, (y - cy) / h]);
  };
  const a = norm(from);
  const b = norm(to);
  let best = Infinity;
  let shift = 0;
  for (let s = 0; s < b.length; s++) {
    let sum = 0;
    for (let k = 0; k < a.length; k++) {
      const q = b[(k + s) % b.length];
      sum += (q[0] - a[k][0]) ** 2 + (q[1] - a[k][1]) ** 2;
    }
    if (sum < best) {
      best = sum;
      shift = s;
    }
  }
  shiftCache.set(i, shift);
  return shift;
}

function transit(p, logoPts, targetPts, i) {
  if (p <= 0) return logoPts;
  if (p >= 1) return targetPts;
  const r = easeInOut(clamp(p / 0.5));
  const m = easeOut(clamp((p - 0.3) / 0.62));
  const q = turned(logoPts, r);
  const s = bestShift(i, turned(logoPts, 1), targetPts);
  // landing twang: the strings overshoot their rest line and ring once
  const tw = p > 0.55 ? Math.sin(((p - 0.55) / 0.45) * Math.PI * 2) * (1 - (p - 0.55) / 0.45) * 26 : 0;
  return q.map(([x, y], k) => {
    const t = targetPts[(k + s) % targetPts.length];
    const u = clamp((t[0] - X0) / (X1 - X0));
    return [x + (t[0] - x) * m, y + (t[1] - y) * m + tw * Math.sin(Math.PI * u) * (SLOT[i] < 3 ? -0.6 : 1)];
  });
}

export default { pieces, poses, transit };
