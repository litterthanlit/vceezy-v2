// BASS — "Clef built from the logo's crescents" (hybrid h4), REFINED.
// Files: refined.mjs (this) + refined-core.mjs (parametric clef) + refined-lib.mjs (brush space).
//
// HELD (frozen read): one continuous brush clef — round ball, neck rising tangent off
// it and running straight into the curl (no detached teardrop, no near-miss at 12
// o'clock) — with ONE nested logo crescent inside the curl (needle tips, runs from
// ~1 to ~7 o'clock parallel to the inner edge, slit >= 21 units so it reads as a
// deliberate ')' at 90px) and a solid colon. Spans y 22..573, colon set further out.
//
// HOLD (parametric: hold(t) -> state, clef.build(state) -> pieces; 120 bpm):
//   coil    the slit closes and the curl swallows its echo (a pure single-stroke clef),
//           dots drawn in, ball and tail tuck;
//   KICK    the curl swings out like a cone (sideways more than tall), the ball punches,
//           the inner echo swells and the AIR — the logo's innermost ')', hidden in the
//           cone's band — swells out of the OUTER edge, unzips into a full-weight ')'
//           and flies ~80 units right, thinning and receding: for an instant the clef
//           shows the logo's ")))" (echo · curl · air) and the kick pushes air past the
//           silhouette. Dots are thrown out and apart (stretch capped: <= 1.28:1);
//   rebound the cone snaps back past rest, tail whips, dots recoil;
//   ring    a smaller second swing, dots thrown again, settle.
//   Crescents never cross an edge at an angle: a parked crescent rises out of the band
//   as a thinner copy of itself, then its slit opens uniformly (core: park()).
//
// TRANSIT: see the transit section — a clockwise vortex on the left, an in-place fold
// on the right, and stroke pieces that land on the clef's own path as short needle-
// tipped crescents and extend until their seams overlap (no jogs at the joints).
// Mapping (logo order L0, R0, L1, R1, L2, R2, L3, R3):
//   head, dotHi, top, dotLo, echo1, descent, tail, echo2 (the air).
// The choreography runs on one shared p: export stagger: 0.
import { makeClef, framesOf } from "./refined-core.mjs";
import { logoFrame, intrinsic, outlineFrom, mixF, align, resampleClosed, clamp, smooth, mix, nearAngle, centroid, keepInside, relaxed, resampleFrame, resampleOpen, normals, teardropFrame } from "./refined-lib.mjs";

export const clef = makeClef({
  P: { Y: [22, 573], dot: { x: 3.32, y: 0.54, r: 0.28 } },
  seam: 0.36,
  spine: [
    { role: "neck", a: 0, b: 1.3 },
    { role: "top", a: 1.3, b: 3.0 },
    { role: "descent", a: 3.0, b: 4.8 },
    { role: "tail", a: 4.8, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 2.05, b: 6.05, w: 0.3, gap: 0.15, pow: 1.0, hidden: true, flush: true },
    // the AIR: hidden mid-band at rest, fired out of the cone's outer edge on the kick
    { role: "echo2", a: 2.62, b: 4.95, w: 0.3, gap: 0.1, pow: 1.0, wave: true },
  ],
  tailDamp: 0.75,
  openY: 0.45,
  dotStretchMax: 0.08, // with the kick squash the colon peaks at ~1.3:1, never "eyes"
  flyY: 0.35,
  headMap: true,
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  order: ["head", "dotHi", "top", "dotLo", "echo1", "descent", "tail", "echo2"],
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
const REST = { nestE1: 1, wE1: -0.2, ball: 1, sy: 1 };
const DELTA = {
  // inhale: the curl coils and swallows its echo, dots drawn in, tail tucks
  coil: { open: -0.12, swing: 4, nestE1: -1, dots: -0.6, ball: -0.1, tail: -0.8, sy: 0.015, weight: -0.05 },
  // PUNCH: the curl swings out like a cone; both echoes burst out full weight (the logo's ")))"), dots fired off
  kick: { open: 0.18, swing: -4, weight: 0.12, wE1: 0.3, dots: 1, dotStretch: 0.3, ball: 0.16, tail: 0.12, sy: -0.05 },
  // snap back past rest: curl contracts, tail whips, dots recoil inward
  rebound: { open: -0.14, swing: 5, dots: -0.6, ball: -0.08, tail: -1.1, sy: 0.02, weight: -0.08 },
  // a smaller second swing
  ring: { open: 0.1, swing: -2, dots: 0.5, dotStretch: 0.2, ball: 0.06, tail: 0.25, weight: 0.06, sy: -0.03 },
};
/** Engine state for pose weights w = {coil, kick, rebound, ring} (each 0..1). */
export const stateOf = (w = {}) => {
  const f = { ...REST };
  for (const [k, d] of Object.entries(DELTA)) for (const [p, v] of Object.entries(d)) f[p] = (f[p] ?? 0) + v * (w[k] ?? 0);
  const { nestE1, wE1, ...st } = f;
  st.nest = { echo1: clamp(nestE1) };
  st.echoW = { echo1: wE1 };
  st.wave = { emerge: 0, fly: 0, w: 1 };
  return st;
};
/** Normalised attack/decay bump: 0 before x0, peaks at 1. */
const bump = (x, a, b) => {
  if (x <= 0) return 0;
  const peak = a * Math.log(1 + b / a);
  const f = (y) => (1 - Math.exp(-y / a)) * Math.exp(-y / b);
  return f(x) / f(peak);
};
// AIR pulses: a ')' leaves the cone's outer edge, flies `fly` staff spaces while it
// thins to nothing (T s), returns unseen (R s), and regrows hidden mid-band (G s).
const WAVES = [{ t0: 0.0, em: 0.03, fly: 0.56, T: 0.15, R: 0.06, G: 0.03, w0: 1.15 }];
const easeO = (x) => 1 - (1 - clamp(x)) ** 3;
export function waveAt(tau) {
  for (const P of WAVES) {
    const x = tau - P.t0;
    if (x < 0 || x > P.T + P.R + P.G) continue;
    if (x <= P.T) {
      const emerge = 1 - (1 - clamp(x / P.em)) ** 2; // quadratic: a punch, but not a one-frame strobe
      const dis = smooth(0.1, 1, x / P.T); // dissipation: thinner AND shorter, a receding crescent
      return { emerge, fly: P.fly * easeO((x / P.T) * 0.85 + 0.15 * (x / P.T) ** 2), w: mix(1, P.w0, emerge) * (1 - dis) ** 0.45, scale: 1 - 0.62 * dis };
    }
    if (x <= P.T + P.R) {
      const r = smooth(0, 1, (x - P.T) / P.R);
      return { emerge: 1 - r, fly: P.fly * (1 - r), w: 0, scale: mix(0.38, 1, r) };
    }
    return { emerge: 0, fly: 0, w: smooth(0, 1, (x - P.T - P.R) / P.G) };
  }
  return { emerge: 0, fly: 0, w: 1 };
}
export function hold(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = ((t % period) + period) % period; // since the kick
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
  // the dots are fired a beat behind the cone (they're thrown, not hinged): own, slower envelope
  const wd = { ...w, kick: bump(tau, 0.03, 0.1), rebound: bump(tau - 0.14, 0.04, 0.1), ring: bump(tau - 0.27, 0.04, 0.1) };
  st.dots = Object.entries(DELTA).reduce((a, [k, d]) => a + (d.dots ?? 0) * (wd[k] ?? 0), 0);
  st.dotStretch = Object.entries(DELTA).reduce((a, [k, d]) => a + (d.dotStretch ?? 0) * (wd[k] ?? 0), 0);
  st.wave = waveAt(tau);
  return st;
}

// keyframes = hold() sampled at those moments (exactly what the runtime draws)
export const POSE_T = { anticipate: 0.485, kick: 0.04, rebound: 0.175, ring: 0.262 };
export const POSES = Object.fromEntries(Object.entries(POSE_T).map(([k, t]) => [k, hold(t)]));

// ------------------------------------------------------------------ transit
// Logo -> clef, all in brush space (every in-flight piece is a crescent rebuilt
// from its own curvature + width profile, so tips stay crisp).
//   LEFT  "(((" is a vortex about the curl's hollow, turning clockwise; the inner
//         arcs spin faster and shrink first (one swirl). L1 peels off at ~110 deg
//         as the top, L2 at ~220 deg as the inner echo, L3 (the vortex's core)
//         at ~300 deg drops out as the tail. The big "(" (L0) frames the vortex,
//         then rolls in behind it and condenses into the ball.
//   RIGHT ")))" folds in place: R2 slides onto the clef's path as the down-stroke,
//         R3 (the logo's innermost ")") closes into R2's band and stays hidden
//         there as the AIR that fires out on every kick; R1/R0 condense into the dots.
//   TRACK the three stroke pieces first land on the clef's own path as SHORT
//         crescents, tip-to-tip like the logo's arcs, then extend along the path
//         until their pointed seams overlap into one stroke. Joints are always
//         tip-to-tip on one curve, so no piece ever crosses another at an angle.
const ROLES = clef.opt.order;
const K = clef.K;
const G = clef.G;
const REST_ST = stateOf();
const FR = framesOf(clef, REST_ST); // rest crescents as brush frames (logo space)
const V = clef.toLogo(clef.P.hollow); // the vortex: the curl's hollow
const EPS = 1.8; // angles are measured on an ellipse as wide as the logo
const polar = (q) => [Math.atan2((q[1] - V[1]) * EPS, q[0] - V[0]), Math.hypot(q[0] - V[0], (q[1] - V[1]) * EPS)];
const fromPolar = (a, r) => [V[0] + r * Math.cos(a), V[1] + (r * Math.sin(a)) / EPS];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const nrm = (v) => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

// ---- the track: the clef's own path. A stroke piece at length k (0..1] is its
// rest run compressed about its middle along the path (same widths, slimmed a touch).
const SPINE = { top: 1, descent: 2, tail: 3 };
const RAW = Object.fromEntries(Object.entries(SPINE).map(([r, k]) => [r, clef.spineFrame(k, REST_ST, 260)]));
const SC = Object.fromEntries(Object.entries(RAW).map(([r, f]) => [r, (f.ss[0] + f.ss.at(-1)) / 2]));
const TRACK_W = 0.75; // short pieces are slim (logo-crescent proportions) and swell as they extend
const tPos = (s) => clef.toLogo(G.at(s));
// width factor of a piece at length k: slim while short, exactly full well before it lands
const slimOf = (k, k0) => 1 - TRACK_W * (1 - k0) * smooth(0, 1, (1 - k) / (1 - k0)) ** 1.6;
// while short, a piece wears an even logo-crescent swell (same peak, same inside/
// outside bias as the run); it takes on the run's real profile only as it extends
const evenWidths = (wl, wr, t) => {
  if (t <= 0) return [wl, wr];
  const n = wl.length;
  const prof = wl.map((_, j) => Math.sin((Math.PI * j) / (n - 1)) ** 1.5); // needle tips, like the logo's
  const tot = wl.map((v, j) => v + wr[j]);
  const k = Math.max(...tot); // same peak weight as the run (not same area: that would bloat it)
  const bias = (j) => (tot[j] > 1e-6 ? wl[j] / tot[j] : 0.5);
  const T = tot.map((v, j) => mix(v, prof[j] * k, t));
  return [T.map((v, j) => v * bias(j)), T.map((v, j) => v * (1 - bias(j)))];
};
/** A stroke piece at length k: samples along the path (staff s), logo positions, logo widths. */
function trackRaw(role, k) {
  const { ss, wl, wr } = RAW[role];
  const c = SC[role];
  const pl = PLAN[role];
  const u = (1 - k) / (1 - pl.k0); // 1 = short, 0 = full length
  const wk = K * slimOf(k, pl.k0);
  // stays needle-tipped until the overlap is deep enough to hide the run's own seam taper
  const [el, er] = evenWidths(wl, wr, smooth(0.1, 1, u) ** 0.6 * 0.95);
  const st = ss.map((s) => c + (s - c) * k);
  return { st, C: st.map(tPos), wl: el.map((v) => v * wk), wr: er.map((v) => v * wk) };
}
const trackFrame = (role, k) => {
  const r = trackRaw(role, k);
  return intrinsic(resampleFrame(r.C, r.wl, r.wr));
};
// the AIR (echo2) rides inside the down-stroke's band, parked flush against its
// CURRENT outer edge (so it can never poke out of a short, lens-shaped down-stroke)
const E2 = clef.opt.echoes.find((e) => e.role === "echo2");
const E2RAW = (() => {
  const fr = clef.echoFrame(E2, REST_ST, 200);
  const n = fr.C.length;
  const ss = fr.C.map((_, j) => mix(E2.a, E2.b, j / (n - 1)));
  return { ss, ew: fr.wl.map((v, j) => v + fr.wr[j]) };
})();
const lerpAt = (xs, ys, x) => {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let lo = 0, hi = xs.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m;
    else hi = m;
  }
  return mix(ys[lo], ys[hi], (x - xs[lo]) / (xs[hi] - xs[lo]));
};
function airFrame(kd) {
  const { ss, ew } = E2RAW;
  const d = trackRaw("descent", kd);
  const c = SC.descent;
  const k = kd ** 1.5; // shorter than the down-stroke while it is short
  const st = ss.map((s) => c + (s - c) * k);
  const P = st.map(tPos);
  const N = normals(P);
  const wk = K * slimOf(kd, PLAN.descent.k0);
  const C = [], w = [];
  st.forEach((s, j) => {
    const wr = lerpAt(d.st, d.wr, s);
    const band = wr + lerpAt(d.st, d.wl, s);
    const e = Math.min(ew[j] * wk, band * 0.9);
    const o = -(wr - e / 2 - band * 0.03);
    C.push([P[j][0] + N[j][0] * o, P[j][1] + N[j][1] * o]);
    w.push(e / 2);
  });
  return intrinsic(resampleFrame(C, w, w.slice()));
}

// ---- the head as a brush frame: a centreline from the ball's far side through its
// centre into the neck path, widths ray-cast against the exact filleted head, so the
// stroke the logo arc becomes in flight already IS the head.
function headFrame(outline) {
  const R = clef.P.headR;
  const s1 = 0.75;
  const sEnd = clef.opt.spine[0].b + (clef.opt.seam ?? 0.33);
  const P1 = G.at(s1);
  const T1 = nrm(sub(G.at(s1 + 0.01), G.at(s1 - 0.01)));
  const d = nrm(P1);
  const L1 = Math.hypot(P1[0], P1[1]);
  const pts = [];
  for (let i = 0; i < 40; i++) pts.push([-d[0] * R * (1 - i / 40), -d[1] * R * (1 - i / 40)]);
  for (let i = 0; i < 60; i++) {
    const u = i / 60;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    pts.push([h10 * d[0] * L1 + h01 * P1[0] + h11 * T1[0] * L1, h10 * d[1] * L1 + h01 * P1[1] + h11 * T1[1] * L1].map((v, k) => v + h00 * 0));
  }
  for (let i = 0; i <= 120; i++) pts.push(G.at(mix(s1, sEnd, i / 120)));
  const C = resampleOpen(pts.map(clef.toLogo), 400);
  const N = normals(C);
  const n0 = outline.length;
  const inside = (q) => {
    let c = false;
    for (let i = 0, j = n0 - 1; i < n0; j = i++) {
      const a = outline[j], b = outline[i];
      if (a[1] > q[1] !== b[1] > q[1] && q[0] < a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) c = !c;
    }
    return c;
  };
  const ray = (q, v) => {
    let best = 0;
    let t0 = Infinity;
    for (let i = 0; i < n0; i++) {
      const a = outline[i], b = outline[(i + 1) % n0];
      const e = sub(b, a);
      const den = v[0] * e[1] - v[1] * e[0];
      if (Math.abs(den) < 1e-12) continue;
      const w = sub(a, q);
      const t = (w[0] * e[1] - w[1] * e[0]) / den;
      const u = (w[0] * v[1] - w[1] * v[0]) / den;
      if (t > 1e-9 && u >= 0 && u <= 1 && t < t0) t0 = t;
    }
    best = isFinite(t0) ? t0 : 0;
    return best;
  };
  const wl = [], wr = [];
  C.forEach((q, j) => {
    if (!inside(q)) {
      wl.push(0);
      wr.push(0);
      return;
    }
    wl.push(ray(q, N[j]));
    wr.push(ray(q, [-N[j][0], -N[j][1]]));
  });
  wl[0] = wr[0] = wl[wl.length - 1] = wr[wr.length - 1] = 0;
  // non-uniform samples, dense at the ball end, so 64 samples draw a ROUND cap
  const cum = [0];
  for (let j = 1; j < C.length; j++) cum.push(cum[j - 1] + Math.hypot(C[j][0] - C[j - 1][0], C[j][1] - C[j - 1][1]));
  const L = cum.at(-1);
  const NSH = 64;
  const Cs = [], ls = [], rs = [];
  for (let j = 0; j < NSH; j++) {
    const u = j / (NSH - 1);
    const x = L * mix(u, 1 - Math.cos((Math.PI / 2) * u), 0.7);
    Cs.push([lerpAt(cum, C.map((q) => q[0]), x), lerpAt(cum, C.map((q) => q[1]), x)]);
    ls.push(lerpAt(cum, wl, x));
    rs.push(lerpAt(cum, wr, x));
  }
  return intrinsic({ C: Cs, wl: ls, wr: rs }, true);
}

// ---- flight plans. f: [start, landed-on-slot]; ext: [start, end] of the extension
// along the track (k0 -> 1). vortex: turns with the left vortex (own turn, own seed size).
const PLAN = {
  descent: { f: [0.0, 0.36], track: true, k0: 0.5, ext: [0.34, 0.7], near: true },
  echo2: { f: [0.04, 0.4], air: true, near: true },
  dotLo: { f: [0.06, 0.56], kind: "dot", near: true },
  dotHi: { f: [0.09, 0.6], kind: "dot", near: true },
  head: { f: [0.02, 0.58], kind: "head", rDelay: 0.34 },
  top: { f: [0.0, 0.44], vortex: true, track: true, k0: 0.55, ext: [0.46, 0.74], seed: 0.62, peel: 0.5 },
  echo1: { f: [0.0, 0.62], vortex: true, seed: 0.4, peel: 0.55 },
  tail: { f: [0.0, 0.52], vortex: true, track: true, k0: 0.42, ext: [0.52, 0.78], seed: 0.4, peel: 0.74 },
};
// in-out, but with a live start (no dead zone): 35% linear
const ease = (t) => {
  const u = clamp(t);
  return 0.35 * u + 0.65 * (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
};
const easeInOut = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};
const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
const areaOf = (pts) => pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;
const kOf = (pl, p) => (pl.track ? mix(pl.k0, 1, easeInOut((p - pl.ext[0]) / (pl.ext[1] - pl.ext[0]))) : 1);
const landOf = (pl) => (pl.track ? pl.ext[1] : pl.air ? PLAN.descent.ext[1] : pl.f[1]);
// the slot this piece is heading for at progress p (moves while a track piece extends)
function slot(pl, p) {
  if (pl.role === "echo2") return airFrame(kOf(PLAN.descent, p));
  if (pl.track) return trackFrame(pl.role, kOf(pl, p));
  return pl.dst;
}

const CACHE = new Map();
function plan(i, logo, target) {
  if (CACHE.has(i)) return CACHE.get(i);
  const role = ROLES[i];
  const pl = { role, ...PLAN[role], src: intrinsic(logoFrame(logo)) };
  if (pl.kind === "head") {
    pl.dst = headFrame(target);
  } else if (pl.kind === "dot") {
    const c = centroid(target);
    const r = Math.sqrt(Math.abs(areaOf(target)) / Math.PI);
    const ang = Math.atan2(V[1] - c[1], V[0] - c[0]); // soft point leans back toward the hollow, as at rest
    pl.dst = intrinsic(teardropFrame(c, r * 0.98, ang, r * 0.6, 0));
  } else if (pl.track) pl.dst = trackFrame(role, pl.k0);
  else if (pl.air) pl.dst = airFrame(PLAN.descent.k0);
  else pl.dst = intrinsic(FR[role]);
  if (pl.kind) {
    const ln = outlineFrom(pl.dst, pl.dst.M, pl.dst.H);
    pl.endT = align(ln, resampleClosed(target, ln.length));
    pl.corr = pl.endT.map((q, j) => sub(q, ln[j]));
  }
  if (pl.air) {
    // the hidden air settles onto its exact rest outline (full band) over the last stretch
    const a1 = airFrame(1);
    const ln = outlineFrom(a1, a1.M, a1.H);
    pl.endT = align(ln, resampleClosed(target, ln.length));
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

function transit(pIn, logo, target, i) {
  const p = clamp(pIn);
  const pl = plan(i, logo, target);
  const [f0, f1] = pl.f;
  if (p <= f0) return logo;
  if (p >= landOf(pl)) return target;

  // on the slot: only the extension along the track is left
  if (p >= f1) {
    const D = slot(pl, p);
    let pts = outlineFrom(D, D.M, D.H);
    if (pl.air) {
      const [e0, e1] = PLAN.descent.ext;
      const b = smooth(e0 + 0.55 * (e1 - e0), e1, p);
      if (b > 0) pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
    }
    return keepInside(pts);
  }
  const u = (p - f0) / (f1 - f0);
  const D = slot(pl, p);
  const dM = sub(D.M, pl.dst.M);
  const dH = D.H - pl.dst.H;

  if (pl.vortex) {
    // own turn, eased over its own window: the inner arcs (bigger turns) spin faster
    const turn = pl.a1 - pl.a0;
    const psi = turn * ease(u);
    const g = psi / turn;
    const sc = mix(1, pl.seed, easeOut(g / 0.45)); // seed size: the inner arcs shrink first
    const d0 = sub(pl.src.M, V);
    const R0 = Math.hypot(d0[0], d0[1]);
    const A0 = Math.atan2(d0[1], d0[0]);
    const peel = smooth(pl.peel, 1, g);
    const D1 = sub(pl.dst.M, V);
    const A1 = nearAngle(Math.atan2(D1[1], D1[0]), A0 + turn);
    const ang = mix(A0 + psi, A1 - turn + psi, peel);
    const rr = mix(R0 * sc, Math.hypot(D1[0], D1[1]), peel);
    const H = pl.src.H + psi + (nearAngle(pl.dst.H, pl.src.H + turn) - (pl.src.H + turn)) * peel + dH * peel;
    const rx = relaxed(pl.src, smooth(0, 0.3, g));
    const ws = mix(1, sc, 0.6);
    const scaled = { ...rx, tauMean: undefined, Lam: rx.Lam * sc, wl: rx.wl.map((w) => w * ws), wr: rx.wr.map((w) => w * ws) };
    const M = [V[0] + rr * Math.cos(ang) + dM[0] * peel, V[1] + rr * Math.sin(ang) + dM[1] * peel];
    return keepInside(outlineFrom(mixF(scaled, D, peel, 0), M, H));
  }

  const fs = freeState(pl, p);
  let { f, M, H } = fs;
  if (pl.air) {
    // R3 closes into R2's band while R2 is still flying: steer it toward a thinner,
    // shorter copy of R2's CURRENT stroke (on R2's outer side), so it never pokes out
    const dpl = CACHE.get(ROLES.indexOf("descent"));
    const ds = dpl && p > dpl.f[0] ? (p >= dpl.f[1] ? slotState(dpl, p) : freeState(dpl, p)) : null;
    const h = ds ? smooth(0.05, 0.2, p) * (1 - smooth(0.3, f1, p)) : 0;
    if (h > 0) {
      const n = ds.f.wl.length;
      const m = (n >> 1) - 1;
      const thin = 0.3;
      const ins = { Lam: ds.f.Lam * 0.84, tau: ds.f.tau, wl: ds.f.wl.map((w) => w * thin), wr: ds.f.wr.map((w) => w * thin) };
      const off = ds.f.wr[m] * (1 - thin) * 0.45;
      const nl = [-Math.sin(ds.H), Math.cos(ds.H)];
      const Mi = [ds.M[0] - nl[0] * off, ds.M[1] - nl[1] * off];
      f = mixF({ ...f, tauMean: undefined }, ins, h, 0);
      M = [mix(M[0], Mi[0], h), mix(M[1], Mi[1], h)];
      H = mix(H, nearAngle(ds.H, H), h);
    }
  }
  let pts = outlineFrom(f, M, H);
  if (pl.kind === "head") {
    // the exact filleted head minus its brush-frame approximation, carried with the
    // moving piece: the ball end rounds off in flight instead of showing a chord
    const c = smooth(0.15, 0.7, fs.u);
    const a = H - pl.dst.H;
    const ca = Math.cos(a), sa = Math.sin(a);
    const N = pts.length;
    // only around the ball end (frame index 0 = both ends of the outline list)
    const wj = (j) => c * (1 - smooth(18, 34, Math.min(j, N - 1 - j)));
    pts = pts.map((q, j) => [q[0] + (pl.corr[j][0] * ca - pl.corr[j][1] * sa) * wj(j), q[1] + (pl.corr[j][0] * sa + pl.corr[j][1] * ca) * wj(j)]);
  }
  if (pl.kind) {
    const b = smooth(pl.kind === "dot" ? 0.55 : 0.84, 1, fs.u);
    pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
  }
  return keepInside(pts);
}

/** Brush state of a piece sitting on its slot (only the track extension left). */
function slotState(pl, p) {
  const D = slot(pl, p);
  return { f: D, M: D.M, H: D.H, u: 1 };
}
/** Brush state of a free-flying (non-vortex) piece: orbit about the hollow + shape blend. */
function freeState(pl, p) {
  const [f0, f1] = pl.f;
  const u = clamp((p - f0) / (f1 - f0));
  const D = slot(pl, p);
  const dM = sub(D.M, pl.dst.M);
  const dH = D.H - pl.dst.H;
  const e = ease(u);
  const ea = easeOut(u * 0.8 + 0.2 * e);
  const dot = pl.kind === "dot";
  const uu = pl.air ? easeInOut(u) : u;
  const ang = mix(pl.a0, pl.a1, pl.air ? uu : ea);
  const rr = mix(pl.r0, pl.r1, dot ? easeOut(u) : pl.rDelay ? ease((u - pl.rDelay) / (1 - pl.rDelay)) : pl.air ? uu : e);
  const H = mix(pl.src.H, pl.H1, dot ? smooth(0.4, 1, u) : pl.air ? uu : ea) + dH * ea;
  const beta = dot ? smooth(0, 0.5, u) : pl.kind ? smooth(pl.rDelay ?? 0, 0.85, u) : pl.air ? smooth(0.05, 0.8, u) : smooth(0.06, 0.9, u);
  const rx = { ...relaxed(pl.src, smooth(0, 0.4, u)), tauMean: undefined };
  const M0 = fromPolar(ang, rr);
  return { f: mixF(rx, D, beta, 0), M: [M0[0] + dM[0] * ea, M0[1] + dM[1] * ea], H, u };
}

export default {
  pieces: () => clef.build(stateOf()),
  poses: () => Object.entries(POSES).map(([label, st]) => ({ label, pieces: clef.build(st) })),
  transit,
  // the choreography runs on one shared p: no per-ring stagger, in or out
  stagger: 0,
  leaveStagger: 0,
};
