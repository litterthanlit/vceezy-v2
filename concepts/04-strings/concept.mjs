/**
 * Bass — "Ringing E" (vibrating bass strings), iteration 9 (final).
 *
 * Four bass strings, thickest at the bottom (G D A E, as in bass tab), share
 * one nut and one bridge: every tip lands on the same two verticals. G, D and
 * A lie still; the fat E string has been plucked and is caught ringing —
 * drawn as the string plus four after-images, a lens of nested arcs pinned at
 * both ends (the logo's own crescents, turned on their side).
 *
 * Transit: the logo turns a quarter-turn clockwise so its waves stand on their
 * side, then every arc pulls taut into a string and lands with a twang. After
 * the turn the arcs stack top→bottom as L0 L1 L2 L3 | R3 R2 R1 R0, and they
 * are mapped onto the strings in that same order, so no paths cross.
 *
 * Hold motion (poses): rest → pull (the E is hooked up into a V) → SNAP (the
 * E slams down into a wide blur, the other strings ring in sympathy) →
 * rebound (it swings back up toward the A) → ring (decaying, each string at
 * its own pitch: lower = slower and wider).
 */
import { CX, CY, brush, swell, bent } from "./lib.mjs";

const X0 = 96; // nut
const X1 = 1244; // bridge
const Y = { G: 48, D: 122, A: 196, E: 389 };
const W = { G: 28, D: 36, A: 44, E: 56 };
// E exposures top→bottom: outer ghost, inner ghost, the string, inner, outer.
// The ghosts thin out the further they swing, like the logo's arcs.
const EXPO = [
  { amp: -132, w: 30, pw: 0.85 },
  { amp: -68, w: 36, pw: 0.72 },
  { amp: 0, w: W.E, pw: 0 }, // the string itself (string profile)
  { amp: 68, w: 36, pw: 0.72 },
  { amp: 132, w: 30, pw: 0.85 },
];

/** String profile: pointed tips, smoothstep into a gently swelled body. */
const strW = (max, tau = 0.1, belly = 0.08) => (s) => {
  const t = Math.min(1, s / tau, (1 - s) / tau);
  return max * Math.sqrt(3 * t * t - 2 * t * t * t) * (1 - belly + belly * Math.sin(Math.PI * s));
};
// the E string tapers longer, so it slips cleanly into the ghosts at the anchors
const strE = (max) => strW(max, 0.2, 0.14);

const sine = (a) => (s) => a * Math.sin(Math.PI * s);
const flat = () => 0;
/** Finger pull: a straight-sided V with a softened apex. */
const pluckV = (a, at = 0.6) => (s) => {
  const v = s < at ? s / at : (1 - s) / (1 - at);
  return a * (v - 0.06 * Math.exp(-(((s - at) / 0.05) ** 2)));
};

const string = (y, w, f = flat) => brush(bent([X0, y], [X1, y], f, 200), strW(w));
/** One E exposure at amplitude `amp` on top of the shared displacement f; ws scales ghost widths. */
const exposure = ({ w, pw }, amp, f = flat, ws = 1, collapsed = false) =>
  brush(
    bent([X0, Y.E], [X1, Y.E], (s) => f(s) + amp * Math.sin(Math.PI * s), 200),
    pw === 0 ? strE(W.E) : collapsed ? strE(W.E * 0.9) : swell(w * ws, 0, pw)
  );

// target slot (top→bottom: G D A E-2 E-1 E E+1 E+2) per logo piece [L0,R0,L1,R1,L2,R2,L3,R3]
const SLOT = [0, 7, 1, 6, 2, 5, 3, 4];
const ORIGIN_Y = [Y.G, Y.D, Y.A, Y.E, Y.E, Y.E, Y.E, Y.E];

function assemble(slots) {
  return SLOT.map((slot, i) => ({ outline: slots[slot], origin: [CX, ORIGIN_Y[slot]], meta: { slot, string: slot < 3 ? "GDA"[slot] : "E" } }));
}

/** amps: the five E exposure amplitudes (top→bottom); null = all collapsed onto the string. */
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
    { label: "pull", pieces: frame({ amps: null, e: pluckV(-104), a: sine(-16) }) },
    { label: "SNAP", pieces: frame({ amps: [-150, -80, 0, 80, 150], e: sine(14), g: sine(-10), d: sine(-22), a: sine(-34) }) },
    { label: "rebound", pieces: frame({ amps: [-42, -21, 0, 21, 42], ws: 0.6, e: sine(-80), g: sine(-6), d: sine(-14), a: sine(-34) }) },
    { label: "ring", pieces: frame({ amps: [-96, -50, 0, 50, 96], ws: 0.82, e: sine(12), g: sine(6), d: sine(-9), a: sine(15) }) },
  ];
}

// ---- transit: quarter-turn, then pull taut ----------------------------------

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeOut = (x) => 1 - (1 - x) ** 3;
const TURN_C = [CX, 296]; // where the turned logo stands
const TURN_S = 0.42; // how small it gets while standing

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

/**
 * Cyclic point shift that matches the turned arc to its string: compare
 * normalised shapes mostly by x, so tip meets tip and each edge keeps its side
 * (no outline twists while an arc flattens or flips).
 */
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
      sum += (q[0] - a[k][0]) ** 2 + 0.05 * (q[1] - a[k][1]) ** 2;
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
  const r = easeInOut(clamp(p / 0.5)); // the quarter-turn
  const m = easeOut(clamp((p - 0.3) / 0.62)); // pulling taut
  const q = turned(logoPts, r);
  const s = bestShift(i, turned(logoPts, 1), targetPts);
  // landing twang: the strings overshoot and ring once before settling
  const tl = (p - 0.55) / 0.45;
  const tw = tl > 0 ? Math.sin(tl * Math.PI * 2) * (1 - tl) * 30 : 0;
  const dir = SLOT[i] < 3 ? -0.5 : 1;
  return q.map(([x, y], k) => {
    const t = targetPts[(k + s) % targetPts.length];
    const u = clamp((t[0] - X0) / (X1 - X0));
    return [x + (t[0] - x) * m, y + (t[1] - y) * m + tw * dir * Math.sin(Math.PI * u)];
  });
}

export default { pieces, poses, transit };
