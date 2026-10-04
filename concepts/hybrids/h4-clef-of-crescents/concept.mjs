// BASS — "Clef built from the logo's crescents" (hybrid h4).
//
// Held shape: a brush bass clef assembled from logo pieces. The ball + neck is
// one solid teardrop; the curl is ONE big logo-style crescent (swelled, soft
// pointed tips) whose upper tip meets the teardrop's tip at the top with a
// hairline pinch, like the logo's / cassette's tips; inside the curl sits one
// thinner parallel crescent (the logo's ") )" nesting), the dots are small
// solids leaning back toward the hollow. A second crescent hides inside the
// curl's stroke.
//
// Hold motion (parametric: hold(t) -> state, clef.build(state) -> pieces):
//   coil    the curl coils in and swallows its echo (pure single-stroke clef),
//           dots drawn in, ball and tail tuck;
//   KICK    the curl swings out like a cone, both echoes burst out at full
//           weight so the logo's ")))" flashes inside the clef, dots are fired
//           out and apart, the ball punches, the tail flings;
//   rebound the curl snaps back past rest, tail whips, dots recoil inward;
//   ring    a smaller second swing, dots thrown out again, then rest.
// Every pose is the same geometry with a few numbers changed (open, swing,
// weight, nest, dots, ball, tail, squash) — never a tween between outlines.
//
// Transit (logo -> clef), all in brush space so every in-flight piece stays a
// crisp crescent: the left nest "(((" turns clockwise as one shrinking wheel
// about the hollow — its outer arc peels off as the top of the curl, the two
// inner arcs keep turning and land inside the curl as the echoes; the big
// outer "(" rolls in behind the wheel and condenses into the ball; on the
// right ")))" stays nested and folds in place: the outer two condense into the
// dots, the third slides in as the down-stroke, the innermost drops into the
// tail. Mapping (logo order L0, R0, L1, R1, L2, R2, L3, R3):
//   head, dotHi, top, dotLo, echo1, descent, echo2, tail.
import { makeClef, framesOf } from "./core.mjs";
import { logoFrame, intrinsic, outlineFrom, mixF, align, resampleClosed, clamp, smooth, mix, nearAngle, rad, centroid, teardropFrame, keepInside, relaxed } from "./lib.mjs";

export const clef = makeClef({
  pinch: { s: 1.64, gap: 0.11, out: 0.4, in: 0.46, pow: 0.46 },
  spine: [
    { role: "neck", a: 0, b: 1.62 },
    { role: "top", a: 1.62, b: 3.0 },
    { role: "descent", a: 3.0, b: 4.8 },
    { role: "tail", a: 4.8, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 2.2, b: 5.25, w: 0.3, gap: 0.12, pow: 0.8, hidden: true },
    { role: "echo2", a: 2.45, b: 4.95, w: 0.22, gap: 0.12, pow: 0.8, hidden: true },
  ],
  tailDamp: 0.75,
  headMap: true,
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  order: ["head", "dotHi", "top", "dotLo", "echo1", "descent", "echo2", "tail"],
});

// ------------------------------------------------------------- hold motion
// One kick = coil (inhale) → PUNCH (the curl swings out like a cone, the logo's
// nest flashes out of its belly, the dots are fired off, the ball punches, the
// tail flings) → rebound (curl snaps back past rest, swallowing the nest, dots
// recoil inward) → ring (a smaller second swing) → rest.
// hold(t) is exactly what a runtime frame() computes; build(state) is the
// per-frame geometry. Poses below are hold() sampled at those moments.
// Pose deltas from rest (ball and sy are deltas around 1).
// At rest the curl is two nested logo crescents (the stroke + one inner echo);
// a second echo hides inside the stroke until the kick.
const REST = { nestE1: 1, wE1: -0.32, nestE2: 0, wE2: 0, ball: 1, sy: 1 };
const DELTA = {
  // inhale: the curl coils and swallows its echo, dots drawn in, tail tucks
  coil: { open: -0.12, swing: 4, nestE1: -1, dots: -0.6, ball: -0.1, tail: -0.8, sy: 0.06, weight: -0.05 },
  // PUNCH: the curl swings out like a cone; both echoes burst out full weight (the logo's ")))"), dots fired off
  kick: { open: 0.18, swing: -4, weight: 0.12, wE1: 0.32, nestE2: 1, dots: 1, dotStretch: 0.3, ball: 0.16, tail: 0.5, sy: -0.07, lift: -12 },
  // snap back past rest: curl contracts, tail whips, dots recoil inward
  rebound: { open: -0.14, swing: 5, dots: -0.6, ball: -0.08, tail: -1.1, sy: 0.06, weight: -0.08, lift: 4 },
  // a smaller second swing
  ring: { open: 0.1, swing: -2, dots: 0.5, dotStretch: 0.2, ball: 0.06, tail: 0.35, weight: 0.06, sy: -0.03, lift: -8 },
};
/** Engine state for pose weights w = {coil, kick, rebound, ring} (each 0..1). */
export const stateOf = (w = {}) => {
  const f = { ...REST };
  for (const [k, d] of Object.entries(DELTA)) for (const [p, v] of Object.entries(d)) f[p] = (f[p] ?? 0) + v * (w[k] ?? 0);
  const { nestE1, wE1, nestE2, wE2, ...st } = f;
  st.nest = { echo1: clamp(nestE1), echo2: clamp(nestE2) };
  st.echoW = { echo1: wE1, echo2: wE2 };
  return st;
};
/** Normalised attack/decay bump: 0 before x0, peaks at 1. */
const bump = (x, a, b) => {
  if (x <= 0) return 0;
  const peak = a * Math.log(1 + b / a);
  const f = (y) => (1 - Math.exp(-y / a)) * Math.exp(-y / b);
  return f(x) / f(peak);
};
export function hold(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = t % period; // since the kick
  const pre = period - tau; // until the next kick
  const kick = bump(tau, 0.011, 0.055);
  const w = {
    // the coil builds into the kick and is released by it (continuous across the beat)
    coil: Math.max(Math.exp(-pre / 0.06), Math.exp(-tau / 0.012)),
    kick,
    rebound: bump(tau - 0.07, 0.025, 0.08),
    ring: bump(tau - 0.2, 0.03, 0.1),
  };
  const st = stateOf(w);
  // the second echo only shows while the curl is well out, so it never lingers as a sliver
  st.nest.echo2 = smooth(0.35, 0.8, kick);
  // the dots are fired a beat behind the cone (they're thrown, not hinged): own, slower envelope
  const wd = { ...w, kick: bump(tau, 0.022, 0.1), rebound: bump(tau - 0.12, 0.04, 0.1), ring: bump(tau - 0.26, 0.04, 0.1) };
  st.dots = Object.entries(DELTA).reduce((a, [k, d]) => a + (d.dots ?? 0) * (wd[k] ?? 0), 0);
  st.dotStretch = Object.entries(DELTA).reduce((a, [k, d]) => a + (d.dotStretch ?? 0) * (wd[k] ?? 0), 0);
  return st;
}

export const POSES = {
  anticipate: stateOf({ coil: 1 }),
  kick: stateOf({ kick: 1 }),
  rebound: stateOf({ rebound: 1 }),
  ring: stateOf({ ring: 1 }),
};

// ------------------------------------------------------------------ transit
const ROLES = clef.opt.order;
const FR = framesOf(clef, stateOf());
const K = clef.K;
const V = clef.toLogo(clef.P.hollow); // the vortex: the curl's hollow
const HEAD = { c: clef.toLogo([0, 0]), r: clef.P.headR * K, tip: clef.toLogo(clef.G.at(clef.opt.pinch.s - clef.opt.pinch.gap / 2)) };
const EPS = 1.8; // the vortex is an ellipse as wide as the logo: y distances count EPS times
const polar = (q) => [Math.atan2((q[1] - V[1]) * EPS, q[0] - V[0]), Math.hypot(q[0] - V[0], (q[1] - V[1]) * EPS)];
const fromPolar = (a, r) => [V[0] + r * Math.cos(a), V[1] + (r * Math.sin(a)) / EPS];

// f: window on the p clock. wheel: turns with the shared left wheel. near: the shorter way round.
const PLAN = {
  dotLo: { f: [0.06, 0.56], kind: "dot", near: true },
  dotHi: { f: [0.09, 0.6], kind: "dot", near: true },
  descent: { f: [0.0, 0.5], near: true },
  tail: { f: [0.02, 0.64], b0: 0, b1: 0.7 },
  head: { f: [0.02, 0.72], kind: "head", rDelay: 0.36 },
  top: { f: [0.0], wheel: true },
  echo1: { f: [0.0], wheel: true },
  echo2: { f: [0.0], wheel: true },
};
// the wheel: the left nest turns clockwise as one rigid, shrinking wheel about
// the hollow; each arc peels off onto its slot when the turn reaches it
const WHEEL = { t0: 0.0, t1: 0.76, roles: ["top", "echo1", "echo2"], shrink: 0.5 };

// in-out, but with a live start (no dead zone): 35% linear
const ease = (t) => {
  const u = clamp(t);
  return 0.35 * u + 0.65 * (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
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
      ang = Math.atan2(V[1] - c[1], V[0] - c[0]); // soft point leans back toward the hollow, as at rest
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
  // dots condense along their own arc first, then turn into their lean while small
  const H = mix(pl.src.H, pl.H1, pl.kind === "dot" ? smooth(0.4, 1, u) : ea);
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
  pieces: () => clef.build(stateOf()),
  poses: () => Object.entries(POSES).map(([label, st]) => ({ label, pieces: clef.build(st) })),
  transit,
};
