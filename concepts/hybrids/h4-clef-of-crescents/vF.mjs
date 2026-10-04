// Variant E — pinched clef, transit v2: the left nest turns as a wheel (outer arc
// lands as the top, inner arcs dive into the belly), the right nest folds in place.
import { makeClef, framesOf } from "./core.mjs";
import { logoFrame, intrinsic, outlineFrom, mixF, align, resampleClosed, clamp, smooth, mix, nearAngle, rad, centroid, teardropFrame, keepInside, relaxed } from "./lib.mjs";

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
  order: ["head", "dotHi", "top", "dotLo", "echo1", "descent", "echo2", "tail"],
});

export const POSES = {
  rest: {},
  anticipate: { open: -0.08, swing: -4, echoOpen: { echo1: -0.08, echo2: -0.08 }, dots: -0.45, ball: 0.92, sy: 1.04, tail: -0.5 },
  kick: { open: 0.17, swing: 5, weight: 0.12, echoOpen: { echo1: -0.2, echo2: -0.5 }, echoSwing: { echo1: 1, echo2: 0 }, dots: 1, dotStretch: 0.5, ball: 1.14, tail: 0.6, sy: 0.94 },
  rebound: { open: -0.05, swing: -2, echoOpen: { echo1: -0.05, echo2: -0.05 }, dots: -0.2, tail: -0.6, sy: 1.02 },
};

// ------------------------------------------------------------------ transit
const ROLES = clef.opt.order;
const FR = framesOf(clef, {});
const K = clef.K;
const V = clef.toLogo(clef.P.hollow); // the vortex: the curl's hollow
const HEAD = { c: clef.toLogo([0, 0]), r: clef.P.headR * K, tip: clef.toLogo(clef.G.at(clef.opt.pinch.s - clef.opt.pinch.gap / 2)) };
const EPS = 1.8; // the vortex is an ellipse as wide as the logo: y distances count EPS times
const polar = (q) => [Math.atan2((q[1] - V[1]) * EPS, q[0] - V[0]), Math.hypot(q[0] - V[0], (q[1] - V[1]) * EPS)];
const fromPolar = (a, r) => [V[0] + r * Math.cos(a), V[1] + (r * Math.sin(a)) / EPS];

// f: window on the p clock. wheel: turns with the shared left wheel. near: the shorter way round.
const PLAN = {
  dotLo: { f: [0.1, 0.56], kind: "dot", near: true },
  dotHi: { f: [0.13, 0.6], kind: "dot", near: true },
  descent: { f: [0.04, 0.5], near: true },
  tail: { f: [0.08, 0.66], b0: 0, b1: 0.7 },
  head: { f: [0.1, 0.74], kind: "head", rDelay: 0.32 },
  top: { f: [0.06], wheel: true },
  echo1: { f: [0.06], wheel: true },
  echo2: { f: [0.06], wheel: true },
};
// the wheel: the left nest turns clockwise as one rigid, shrinking wheel about
// the hollow; each arc peels off onto its slot when the turn reaches it
const WHEEL = { t0: 0.06, t1: 0.78, roles: ["top", "echo1", "echo2"], shrink: 0.5 };

const ease = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};
const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
const areaOf = (pts) => pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;

const CACHE = new Map();
function plan(i, logo, target) {
  if (CACHE.has(i)) return CACHE.get(i);
  const role = ROLES[i];
  const pl = { role, ...PLAN[role], src: intrinsic(logoFrame(logo)) };
  if (pl.kind) {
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
      ang = pl.src.H; // keep the crescent's heading: it just condenses
      tip = r * 0.6;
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
  if (!pl.near) while (a1 < a0 - 0.35) a1 += 2 * Math.PI; // clockwise
  // heading: turn with the orbit (a rigid vortex), then settle on the nearest equivalent
  const H1 = nearAngle(pl.dst.H, pl.src.H + (a1 - a0));
  Object.assign(pl, { a0, r0, a1, r1, H1 });
  CACHE.set(i, pl);
  return pl;
}

// shared wheel turn: psi(p) in [0, max turn], eased; each arc lands when psi = its own turn
let WH = null;
function wheel() {
  if (WH) return WH;
  const pls = WHEEL.roles.map((r) => CACHE.get(ROLES.indexOf(r)));
  if (pls.some((x) => !x)) return null;
  const turns = pls.map((x) => x.a1 - x.a0);
  const max = Math.max(...turns);
  const psi = (p) => max * ease((p - WHEEL.t0) / (WHEEL.t1 - WHEEL.t0));
  // invert psi for each arc's landing time
  const land = turns.map((t) => {
    let lo = WHEEL.t0;
    let hi = WHEEL.t1;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (psi(m) < t) lo = m;
      else hi = m;
    }
    return hi;
  });
  WH = { psi, land, turns, pls };
  return WH;
}

function transit(pIn, logo, target, i) {
  const p = clamp(pIn);
  const pl = plan(i, logo, target);
  const f0 = pl.f[0];
  if (p <= f0) return logo;

  if (pl.wheel) {
    const wh = wheel();
    if (!wh) return logo;
    const k = WHEEL.roles.indexOf(pl.role);
    const land = wh.land[k];
    if (p >= land) return target;
    const psi = Math.min(wh.psi(p), wh.turns[k]);
    const g = psi / wh.turns[k]; // 0 → 1 along this arc's own turn
    // shared scale: the wheel shrinks as it turns (to fit on its side), true circle about V
    const sc = mix(1, WHEEL.shrink, easeOut(psi / wh.turns[0]));
    const d0 = [pl.src.M[0] - V[0], pl.src.M[1] - V[1]];
    const R0 = Math.hypot(...d0);
    const A0 = Math.atan2(d0[1], d0[0]);
    const peel = smooth(0.55, 1, g);
    const D1 = [pl.dst.M[0] - V[0], pl.dst.M[1] - V[1]];
    const A1 = nearAngle(Math.atan2(D1[1], D1[0]), A0 + wh.turns[k]);
    const ang = mix(A0 + psi, A1 - wh.turns[k] + psi, peel);
    const rr = mix(R0 * sc, Math.hypot(...D1), peel);
    const H = pl.src.H + psi + (nearAngle(pl.dst.H, pl.src.H + wh.turns[k]) - (pl.src.H + wh.turns[k])) * peel;
    const rx = relaxed(pl.src, smooth(0, 0.3, g));
    const scaled = { ...rx, tauMean: undefined, Lam: rx.Lam * sc, wl: rx.wl.map((w) => w * mix(1, sc, 0.6)), wr: rx.wr.map((w) => w * mix(1, sc, 0.6)) };
    const pts = outlineFrom(mixF(scaled, pl.dst, peel, 0), [V[0] + rr * Math.cos(ang), V[1] + rr * Math.sin(ang)], H);
    return keepInside(pts);
  }

  const f1 = pl.f[1];
  if (p >= f1) return target;
  const u = (p - f0) / (f1 - f0);
  const e = ease(u);
  const ea = easeOut(u * 0.8 + 0.2 * e);
  const ang = mix(pl.a0, pl.a1, ea);
  const rr = mix(pl.r0, pl.r1, pl.kind === "dot" ? easeOut(u) : pl.rDelay ? ease((u - pl.rDelay) / (1 - pl.rDelay)) : e);
  const H = mix(pl.src.H, pl.H1, ea);
  const beta = pl.kind === "dot" ? smooth(0, 0.5, u) : pl.kind ? smooth(pl.rDelay ?? 0, 0.8, u) : smooth(pl.b0 ?? 0.08, pl.b1 ?? 0.9, u);
  const rx = { ...relaxed(pl.src, smooth(0, 0.4, u)), tauMean: undefined };
  let pts = outlineFrom(mixF(rx, pl.dst, beta, 0), fromPolar(ang, rr), H);
  if (pl.kind) {
    const b = smooth(pl.kind === "dot" ? 0.55 : 0.7, 1, u);
    pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
  }
  return keepInside(pts);
}

export default {
  pieces: () => clef.build({}),
  poses: () => Object.entries(POSES).map(([label, st]) => ({ label, pieces: clef.build(st) })),
  transit,
};
