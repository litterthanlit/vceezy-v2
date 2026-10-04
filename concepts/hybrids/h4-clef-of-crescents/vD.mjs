// Variant D — C's pinched clef + the clockwise vortex transit.
import { makeClef, framesOf } from "./core.mjs";
import { logoFrame, intrinsic, outlineFrom, mixF, lens, align, resampleClosed, clamp, smooth, mix, nearAngle, rad, centroid, wrap, teardropFrame, keepInside } from "./lib.mjs";

export const clef = makeClef({
  pinch: { s: 1.62, gap: 0.07, out: 0.75, in: 0.85, pow: 0.62 },
  spine: [
    { role: "neck", a: 0, b: 1.62 },
    { role: "top", a: 1.62, b: 3.0 },
    { role: "descent", a: 3.0, b: 4.8 },
    { role: "tail", a: 4.8, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 2.25, b: 5.2, w: 0.32, hidden: true },
    { role: "echo2", a: 2.5, b: 4.9, w: 0.24, hidden: true },
  ],
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  order: ["head", "tail", "top", "descent", "dotLo", "echo1", "dotHi", "echo2"],
});

export const POSES = {
  rest: {},
  anticipate: { open: -0.08, swing: -4, echoOpen: { echo1: -0.08, echo2: -0.08 }, dots: -0.45, ball: 0.92, sy: 1.04, tail: -0.5 },
  kick: { open: 0.17, swing: 5, weight: 0.12, echoOpen: { echo1: -0.2, echo2: -0.5 }, echoSwing: { echo1: 1, echo2: 0 }, dots: 1, dotStretch: 0.5, ball: 1.14, tail: 0.6, sy: 0.94 },
  rebound: { open: -0.05, swing: -2, echoOpen: { echo1: -0.05, echo2: -0.05 }, dots: -0.2, tail: -0.6, sy: 1.02 },
};

// ------------------------------------------------------------------ transit
const REST = clef.build({});
const ROLES = clef.opt.order;
const FR = framesOf(clef, {});
const K = clef.K;
const V = clef.toLogo(clef.P.hollow); // the vortex: the curl's hollow
const HEAD = { c: clef.toLogo([0, 0]), r: clef.P.headR * K, tip: clef.toLogo(clef.G.at(clef.opt.pinch.s - clef.opt.pinch.gap / 2)) };

// windows [f0, f1] on the p clock, orbit direction (+1 = clockwise), extra turns
const PLAN = {
  dotHi: { f: [0.0, 0.44], kind: "dot", maxR: 300, lead: 1 },
  dotLo: { f: [0.04, 0.52], kind: "dot", maxR: 300, lead: 1 },
  echo2: { f: [0.02, 0.5], near: true },
  echo1: { f: [0.06, 0.58], near: true },
  descent: { f: [0.1, 0.66], near: true },
  top: { f: [0.16, 0.74] },
  head: { f: [0.06, 0.72], kind: "head" },
  tail: { f: [0.1, 0.8], b0: 0, b1: 0.6 },
};

const ease = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};
const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
const EPS = 1.8; // the vortex is an ellipse as wide as the logo: y distances count EPS times
const polar = (q) => [Math.atan2((q[1] - V[1]) * EPS, q[0] - V[0]), Math.hypot(q[0] - V[0], (q[1] - V[1]) * EPS)];
const fromPolar = (a, r) => [V[0] + r * Math.cos(a), V[1] + (r * Math.sin(a)) / EPS];

const CACHE = new Map();
function plan(i, logo, target) {
  if (CACHE.has(i)) return CACHE.get(i);
  const role = ROLES[i];
  const pl = { role, ...PLAN[role], src: intrinsic(logoFrame(logo)) };
  if (pl.kind === "dot" || pl.kind === "head") {
    // a teardrop stroke: round end on the ball / dot, soft point toward its tip
    let c, r, ang, tip, bend;
    if (pl.kind === "head") {
      c = HEAD.c;
      r = HEAD.r;
      ang = Math.atan2(HEAD.tip[1] - c[1], HEAD.tip[0] - c[0]);
      tip = Math.hypot(HEAD.tip[0] - c[0], HEAD.tip[1] - c[1]) - r;
      bend = rad(70);
    } else {
      c = centroid(target);
      r = Math.sqrt(Math.abs(areaOf(target)) / Math.PI);
      // the dot's soft point leans back toward the hollow
      ang = Math.atan2(V[1] - c[1], V[0] - c[0]);
      tip = r * 0.5;
      bend = 0;
    }
    pl.dst = intrinsic(teardropFrame(c, r * 0.98, ang, tip, bend));
    const ln = outlineFrom(pl.dst, pl.dst.M, pl.dst.H);
    pl.endT = align(ln, resampleClosed(target, ln.length));
  } else {
    pl.dst = intrinsic(FR[role]);
  }
  const [a0, r0] = polar(pl.src.M);
  const [a1raw, r1] = polar(pl.dst.M);
  let a1 = pl.near ? nearAngle(a1raw, a0) : a1raw;
  if (!pl.near) while (a1 < a0 - 0.35) a1 += 2 * Math.PI; // clockwise (allow a small back-swing)
  Object.assign(pl, { a0, r0, a1, r1 });
  let H1 = pl.dst.H;
  if (pl.near) H1 = nearAngle(H1, pl.src.H);
  else while (H1 < pl.src.H - 0.35) H1 += 2 * Math.PI;
  pl.H1 = H1;
  CACHE.set(i, pl);
  return pl;
}
const areaOf = (pts) => pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;

function transit(pIn, logo, target, i) {
  const p = clamp(pIn);
  const pl = plan(i, logo, target);
  const [f0, f1] = pl.f;
  if (p <= f0) return logo;
  if (p >= f1) return target;
  const u = (p - f0) / (f1 - f0);
  const e = ease(u);
  const ea = pl.lead ? easeOut(u) : easeOut(u * 0.85 + 0.15 * e);
  const ang = mix(pl.a0, pl.a1, ea);
  let rr = mix(pl.r0, pl.r1, e);
  if (pl.maxR) rr = Math.min(rr, mix(pl.maxR, Math.max(pl.r1, pl.maxR), smooth(0.75, 1, u)));
  const M = fromPolar(ang, rr);
  const H = mix(pl.src.H, pl.H1, ea);
  const beta = pl.kind ? smooth(0.0, 0.7, u) : smooth(pl.b0 ?? 0.08, pl.b1 ?? 0.9, u);
  let pts = outlineFrom(mixF(pl.src, pl.dst, beta, smooth(0.0, 0.5, u)), M, H);
  if (pl.kind) {
    const b = smooth(0.7, 1, u);
    pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
  }
  return keepInside(pts);
}

export default {
  pieces: () => clef.build({}),
  poses: () => Object.entries(POSES).map(([label, st]) => ({ label, pieces: clef.build(st) })),
  transit,
};
