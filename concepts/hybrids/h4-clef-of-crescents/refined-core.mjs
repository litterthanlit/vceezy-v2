// Parametric clef of crescents. Everything is a function of (opt, state):
// the held shape is state {}, every hold pose is the same geometry with a few
// numbers changed (curl inflation, swing, echo lag, dot flight...).
import {
  rad, clamp, smooth, mix, centroid, boxOf, cumLen, resampleOpen, curvatureCurve, pchip, normals,
  frameOutline, disc, closedUnion, sdPoly, dotShape, CX, CY,
} from "./refined-lib.mjs";

export const BASE = {
  headR: 0.54,
  phi: 195,
  w0: 0.36,
  curve: [
    [0.9, 18, 55],
    [1.5, 55, 48],
    [1.6, 48, 28],
    [1.6, 28, 22],
    [1.75, 20, 32],
  ],
  width: [
    [0, 0.36],
    [0.9, 0.27],
    [1.6, 0.18],
    [2.5, 0.42],
    [3.45, 0.6],
    [3.85, 0.62],
  ],
  taper: 1.7,
  capK: 3.2,
  capPow: 0.75,
  bias: [
    [0, 0],
    [1.75, 0],
    [3.15, -0.35],
    [4.55, -0.25],
    [5.95, 0],
    [7.35, 0],
  ],
  fillet: 0.3,
  dot: { x: 3.12, y: 0.5, r: 0.27 },
  dotTear: 0.3,
  Y: [40, 556],
  hollow: [0.9, 0.25],
};

/** Base (undeformed) path, width and bias in staff space. */
export function basePath(P) {
  const start = [(P.headR - P.w0 / 2) * Math.cos(rad(P.phi)), (P.headR - P.w0 / 2) * Math.sin(rad(P.phi))];
  const th0 = P.phi + 90 - 360;
  const main = curvatureCurve(start, th0, P.curve, 0.004);
  const L = cumLen(main).at(-1);
  const EXT = 1;
  const dir = [Math.cos(rad(th0)), Math.sin(rad(th0))];
  const lead = Array.from({ length: 250 }, (_, i) => [start[0] - dir[0] * EXT * (1 - i / 250), start[1] - dir[1] * EXT * (1 - i / 250)]);
  const N = 8000;
  const path = resampleOpen([...lead, ...main], N);
  const step = (L + EXT) / (N - 1);
  const at = (s) => {
    const f = clamp((s + EXT) / step, 0, N - 1);
    const i = Math.min(N - 2, Math.floor(f));
    const t = f - i;
    return [mix(path[i][0], path[i + 1][0], t), mix(path[i][1], path[i + 1][1], t)];
  };
  const [sMax, wMax] = P.width.at(-1);
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const capLen = (P.capK * decay(1)) / 2 / (L - sMax);
  const cap0 = 1 - capLen;
  const tailW = (d) => (d <= cap0 ? decay(d) : decay(cap0) * Math.max(0, Math.cos((Math.PI / 2) * ((d - cap0) / capLen))) ** P.capPow);
  const knotsT = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, cap0 - 0.02, cap0, cap0 + capLen * 0.5, cap0 + capLen * 0.8, cap0 + capLen * 0.95, 1];
  const W = pchip([...P.width, ...knotsT.map((d) => [sMax + d * (L - sMax), tailW(d)])]);
  const B = pchip(P.bias.map(([s, b]) => [Math.min(s, L), b]));
  return { at, W, B, L };
}

const cosT = (x) => Math.cos((Math.PI / 2) * clamp(x)) ** 0.8;
/**
 * Offset of a parked crescent's near side from the edge it leaves, for out in [0, 1]:
 * 0..0.5  it rises out of the band as a thinner copy of itself (protrusion = k·ew,
 *         a smooth swelling with no corners), 0.5..1 the slit opens uniformly to gap.
 */
const park = (ew, gap, out) => (out <= 0.5 ? -ew * (1 - 2 * clamp(out)) : gap * (2 * Math.min(1, out) - 1));

/**
 * makeClef(opt) → { build(state), roles, fit, ... }
 * opt.spine: [{role, a, b}] stroke runs (s in staff spaces); seams between
 *   consecutive runs are 'soft' (invisible overlap) or 'split' (diagonal hairline).
 * opt.echoes: [{role, a, b, w, gap}] inner echo crescents (offset inside the curl).
 * opt.wave: {role} a front hidden in the down-stroke at rest, fired on the kick.
 */
export function makeClef(opt) {
  const P = { ...BASE, ...(opt.P || {}) };
  const G = basePath(P);
  const H0 = P.hollow;
  const seamLen = opt.seam ?? 0.33;
  const split = opt.split ?? false;
  const gapS = opt.splitGap ?? 0.045; // hairline (staff)

  // ---- deformation of the curl (staff space) -----------------------------------
  // open: inflation about the hollow (cone excursion), ramped in from the neck
  // swing: rotation about the ball centre, ramped in from the neck
  // weight: width multiplier on the curl
  const ramp = (s) => smooth(0.5, 2.3, s) * (1 - (opt.tailDamp ?? 0) * smooth(4.6, 7.4, s));
  function deform(st, lag = 1) {
    const open = (st.open ?? 0) * lag;
    const sw = rad((st.swing ?? 0) * lag);
    return (s, p) => {
      const g = ramp(s);
      // the cone moves out sideways (toward the listener) more than it grows tall
      const k = 1 + open * g;
      const ky = 1 + open * g * (opt.openY ?? 1);
      let x = H0[0] + (p[0] - H0[0]) * k;
      let y = H0[1] + (p[1] - H0[1]) * ky;
      const a = sw * g;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      return [x * c - y * sn, x * sn + y * c];
    };
  }

  /** Frame of the deformed stroke between sa and sb (n samples). Returns {C, wl, wr} with wl inside. */
  // pinch: the stroke tapers to two soft points meeting at s = pinch.s (head | curl)
  const pin = opt.pinch;
  const tipT = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.sin((Math.PI / 2) * x) ** (pin?.pow ?? 0.6));
  const pinchMul = (s, side) => {
    if (!pin) return 1;
    if (side === "head") return tipT((pin.s - pin.gap / 2 - s) / pin.out);
    if (side === "curl") return tipT((s - pin.s - pin.gap / 2) / pin.in);
    return 1;
  };
  function strokeFrame(sa, sb, st, n, widthMul = () => 1, lag = 1) {
    const D = deform(st, lag);
    const wk = 1 + (st.weight ?? 0);
    const ss = Array.from({ length: n }, (_, j) => mix(sa, sb, j / (n - 1)));
    const C = ss.map((s) => D(s, G.at(s)));
    // tail fling: displace near the tip along the outward normal
    if (st.tail) {
      const N0 = normals(C);
      ss.forEach((s, j) => {
        const u = smooth(G.L - 2.2, G.L, s);
        const amp = st.tail * 0.36 * u ** 1.4;
        C[j] = [C[j][0] - N0[j][0] * amp, C[j][1] - N0[j][1] * amp];
      });
    }
    const wl = ss.map((s, j) => (G.W(clamp(s, 0, G.L)) / 2) * (1 + G.B(clamp(s, 0, G.L))) * widthMul(s, j) * mix(1, wk, ramp(s)));
    const wr = ss.map((s, j) => (G.W(clamp(s, 0, G.L)) / 2) * (1 - G.B(clamp(s, 0, G.L))) * widthMul(s, j) * mix(1, wk, ramp(s)));
    return { C, wl, wr, ss };
  }

  // ---- spine runs ---------------------------------------------------------------
  const spine = opt.spine;
  function spineFrame(k, st, n = 260) {
    const run = spine[k];
    const first = k === 0;
    const last = k === spine.length - 1;
    const prevB = first ? null : spine[k - 1].b;
    if (!split) {
      // with a pinch, run 0 (neck) ends in a soft point at the pinch and run 1 starts in one
      const hardA = pin && k === 1;
      const hardB = pin && k === 0;
      const A = first ? run.a : hardA ? pin.s + pin.gap / 2 : run.a - seamLen;
      const Bn = last ? run.b : hardB ? pin.s - pin.gap / 2 : run.b + seamLen;
      const side = pin ? (k === 0 ? "head" : "curl") : null;
      const f = (s) => {
        let v = 1;
        if (!first && !hardA && s < run.a) v = Math.min(v, cosT((run.a - s) / seamLen));
        if (!last && !hardB && s > run.b) v = Math.min(v, cosT((s - run.b) / seamLen));
        return Math.max(0, v) * pinchMul(s, side);
      };
      return strokeFrame(A, Bn, st, n, (s) => f(s));
    }
    // split seams: run k ends on the OUTER edge across [b - ov, b + ov]; run k+1
    // starts on the INNER edge across the same zone; a hairline gap between.
    const ov = seamLen;
    const A = first ? run.a : run.a - ov;
    const Bn = last ? run.b : run.b + ov;
    const fr = strokeFrame(A, Bn, st, n);
    const { ss, wl, wr } = fr;
    const m = (s, c) => {
      // cut position (offset along inside normal) through the seam at c: +Wl at c-ov → -Wr at c+ov
      const u = smooth(c - ov, c + ov, s);
      return u;
    };
    const nwl = [];
    const nwr = [];
    ss.forEach((s, j) => {
      const Wl = wl[j];
      const Wr = wr[j];
      let lo = -Wr; // outer edge
      let hi = Wl; // inner edge
      if (!last && s > run.b - ov) {
        const u = m(s, run.b);
        const cut = mix(Wl, -Wr, u) - gapS / 2;
        hi = Math.min(hi, cut);
      }
      if (!first && s < run.a + ov) {
        const u = m(s, run.a);
        const cut = mix(Wl, -Wr, u) + gapS / 2;
        lo = Math.max(lo, cut);
      }
      if (hi < lo) hi = lo = (hi + lo) / 2;
      // express as centreline shift: keep C, encode as wl = hi, wr = -lo
      nwl.push(hi);
      nwr.push(-lo);
    });
    return { C: fr.C, wl: nwl, wr: nwr, ss };
  }

  // ---- echoes: offset inside the curl -------------------------------------------
  function echoFrame(e, st, n = 200) {
    if (e.wave) {
      // AIR: a crescent hidden in the middle of the curl's band at rest. On the kick it
      // crosses the curl's OUTER edge (emerge 0 -> 1: a bulge that separates into a ')'
      // a hairline gap outside the cone), then flies outward concentric with the curl
      // (fly, staff spaces) while it thins (w -> 0) and dissipates. It rides the curl's
      // own deformation, so it always leaves parallel to the cone.
      const wv = st.wave ?? {};
      const est = { ...st, tail: 0 };
      const fr = strokeFrame(e.a, e.b, est, n);
      const N0 = normals(fr.C);
      const wm = wv.w ?? 1;
      const ew = (j) => e.w * wm * Math.sin((Math.PI * j) / (n - 1)) ** (e.pow ?? 0.7);
      const em = clamp(wv.emerge ?? 0);
      const fly = wv.fly ?? 0;
      const g = e.gap ?? 0.1;
      let C = fr.C.map((p, j) => {
        // gap runs from -ew (parked flush against the outer edge, inside the band) to +gap:
        // the union first swells smoothly outward, then unzips from the tips into a ')'
        const o = -(fr.wr[j] + park(ew(j), g, em) + ew(j) / 2);
        // flight: outward from the cone, flattened toward the horizontal (air thrown at the listener)
        const f = fly * Math.sin((Math.PI * j) / (n - 1)) ** 0.25;
        return [p[0] + N0[j][0] * o - N0[j][0] * f, p[1] + N0[j][1] * o - N0[j][1] * f * (opt.flyY ?? 1)];
      });
      // dissipation: the crescent recedes, scaling down about its own middle (stays a crescent)
      const sc = wv.scale ?? 1;
      if (sc !== 1) {
        const M = C[n >> 1];
        C = C.map((p) => [M[0] + (p[0] - M[0]) * sc, M[1] + (p[1] - M[1]) * sc]);
      }
      const w = fr.ss.map((_, j) => (ew(j) / 2) * sc);
      return { C, wl: w, wr: w.slice() };
    }
    if (e.hidden) {
      // hidden inside the curl at rest; its own inflation (echoOpen) can lag the curl's
      const est = { ...st, tail: e.flush ? st.tail : 0, open: st.echoOpen?.[e.role] ?? st.open ?? 0, swing: st.echoSwing?.[e.role] ?? st.swing ?? 0 };
      const fr = strokeFrame(e.a, e.b, est, n, (s) => pinchMul(s, "curl"));
      const N0 = normals(fr.C);
      const wk = 1 + (st.echoW?.[e.role] ?? 0);
      const ew = (j) => e.w * wk * Math.sin((Math.PI * j) / (n - 1)) ** (e.pow ?? 0.62);
      // nest 0: centred in the curl's band (hidden). nest 1: a parallel crescent inside
      // the curl's inner edge, stacked after the echoes before it with equal gaps
      const nest = st.nest?.[e.role] ?? st.nestAll ?? 0;
      const before = (opt.echoes || []).slice(0, (opt.echoes || []).indexOf(e));
      const stack = before.reduce((a, b) => a + b.w * (1 + (st.echoW?.[b.role] ?? 0)) + (b.gap ?? 0.1), 0);
      const C = fr.C.map((p, j) => {
        if (e.flush) {
          // swallowed = parked flush against the curl's inner edge, inside the band; nesting
          // out, it swells the edge inward and then unzips from its tips (no edge crossings)
          const o = fr.wl[j] + park(ew(j), (e.gap ?? 0.1) + stack, nest) + ew(j) / 2;
          return [p[0] + N0[j][0] * o, p[1] + N0[j][1] * o];
        }
        const oc = (fr.wl[j] - fr.wr[j]) / 2 + (e.off ?? 0);
        const on = fr.wl[j] + (e.gap ?? 0.1) + stack + (e.w * wk) / 2;
        const o = mix(oc, on, nest);
        return [p[0] + N0[j][0] * o, p[1] + N0[j][1] * o];
      });
      const w = fr.ss.map((_, j) => ew(j) / 2);
      return { C, wl: w, wr: w.slice() };
    }
    const lag = st.echoLag?.[e.role] ?? 1;
    const fr = strokeFrame(e.a, e.b, st, n, () => 1, lag);
    const N0 = normals(fr.C);
    const gap = e.gap * (1 + (st.echoGap ?? 0));
    const ew = (j) => e.w * (1 + (st.echoW ?? 0)) * Math.sin((Math.PI * j) / (n - 1)) ** (e.pow ?? 0.62);
    let inner = fr.wl.map((w) => w);
    if (e.inside) {
      // nested inside another echo: base offset = that echo's offset + its width
      const o = echoOffsetCache.get(e.inside);
      inner = inner.map((w, j) => w + o.at(fr.ss[j]));
    }
    const C = fr.C.map((p, j) => {
      const o = inner[j] + gap + ew(j) / 2;
      return [p[0] + N0[j][0] * o, p[1] + N0[j][1] * o];
    });
    // for nesting: record this echo's outer-to-inner extent as a function of s
    const ext = fr.ss.map((s, j) => [s, inner[j] - fr.wl[j] + gap + ew(j)]);
    echoOffsetCache.set(e.role, { at: (s) => ext.reduce((a, q) => (Math.abs(q[0] - s) < Math.abs(a[0] - s) ? q : a))[1] });
    const w = fr.ss.map((_, j) => ew(j) / 2);
    return { C, wl: w, wr: w.slice() };
  }
  const echoOffsetCache = new Map();

  // ---- head: ball + neck -----------------------------------------------------------
  // Head under motion = a per-point map of the rest outline (cheap, runtime-friendly):
  // ball points scale about the ball centre; neck points ride the curl's deformation
  // at their nearest path position, so the neck tip keeps its gap to the curl's tip.
  let HEAD0 = null;
  function headRest() {
    if (HEAD0) return HEAD0;
    const R = P.headR;
    const neck = frameOutline(spineFrame(0, {}, 200));
    const outline = closedUnion([(x, y) => Math.hypot(x, y) - R, (x, y) => sdPoly(x, y, neck)], boxOf([...neck, ...disc([0, 0], R)]), P.fillet, 0.008);
    const sEnd = pin ? pin.s : spine[0].b;
    const SS = Array.from({ length: 500 }, (_, j) => mix(-0.3, sEnd, j / 499));
    const PP = SS.map((x) => G.at(x));
    const frame = (s0, D) => {
      const a = D(s0 - 0.01, G.at(s0 - 0.01));
      const b = D(s0 + 0.01, G.at(s0 + 0.01));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      return { c: D(s0, G.at(s0)), t, n: [-t[1], t[0]] };
    };
    const id = (_, p) => p;
    const pts = outline.map((q) => {
      let bj = 0;
      let bd = Infinity;
      PP.forEach((p, j) => {
        const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
        if (d < bd) {
          bd = d;
          bj = j;
        }
      });
      const s0 = SS[bj];
      const f = frame(s0, id);
      const v = [q[0] - f.c[0], q[1] - f.c[1]];
      return { q, s0, ot: v[0] * f.t[0] + v[1] * f.t[1], on: v[0] * f.n[0] + v[1] * f.n[1], w: smooth(R * 0.95, R * 1.6, Math.hypot(q[0], q[1])) };
    });
    HEAD0 = { outline, pts, frame };
    return HEAD0;
  }
  function headOutline(st) {
    if (opt.headMap) {
      const H = headRest();
      const D = deform(st);
      const k = st.ball ?? 1;
      const cache = new Map();
      return H.pts.map(({ q, s0, ot, on, w }) => {
        const b = [q[0] * k, q[1] * k];
        if (w <= 0) return b;
        let f = cache.get(s0);
        if (!f) cache.set(s0, (f = H.frame(s0, D)));
        const m = [f.c[0] + f.t[0] * ot + f.n[0] * on, f.c[1] + f.t[1] * ot + f.n[1] * on];
        return [mix(b[0], m[0], w), mix(b[1], m[1], w)];
      });
    }
    const R = P.headR * (st.ball ?? 1);
    const neck = frameOutline(spineFrame(0, st, 200));
    // the ball rides the neck root: the neck's s=0 point under deformation stays fixed (ramp=0)
    const c = [0, 0];
    if (opt.headMode === "disc") return disc(c, R, 200);
    return closedUnion([(x, y) => Math.hypot(x - c[0], y - c[1]) - R, (x, y) => sdPoly(x, y, neck)], boxOf([...neck, ...disc(c, R)]), P.fillet, 0.008);
  }

  // ---- dots ------------------------------------------------------------------------
  function dotOutline(up, st) {
    const d = P.dot;
    const out = st.dots ?? 0; // +: fired outward
    const c = [d.x + out * 0.75, up * (d.y + Math.max(0, out) * 0.32 - Math.max(0, -out) * 0.1)];
    const r = d.r * (1 + 0.12 * Math.max(0, out) - 0.1 * Math.max(0, -out));
    // lean: back toward the hollow at rest; along flight when fired
    const lean = (Math.atan2(H0[1] - c[1], H0[0] - c[0]) * 180) / Math.PI;
    // stretched along the flight, but capped (~1.3:1 overall) so the colon stays a colon
    const stretch = 1 + clamp(st.dotStretch ?? 0, -0.08, opt.dotStretchMax ?? 0.17);
    return dotShape(c, r, P.dotTear, lean, stretch);
  }

  // ---- assemble (staff space) ---------------------------------------------------------
  function staffParts(st = {}) {
    echoOffsetCache.clear();
    const parts = {};
    const head = headOutline(st);
    parts[opt.headRole ?? "head"] = head;
    spine.forEach((run, k) => {
      if (k === 0 && !opt.neckSeparate) return; // neck is fused into the head
      parts[run.role] = frameOutline(spineFrame(k, st));
    });
    (opt.echoes || []).forEach((e) => (parts[e.role] = frameOutline(echoFrame(e, st))));
    parts.dotHi = dotOutline(-1, st);
    parts.dotLo = dotOutline(1, st);
    if (opt.extra) Object.assign(parts, opt.extra(st, { G, strokeFrame, P, deform }));
    return parts;
  }

  // fit rest into logo space
  const rest = staffParts({});
  const bb = boxOf(Object.values(rest).flat());
  const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
  const OFF = [CX - ((bb[0] + bb[1]) / 2) * K + (opt.dx ?? 0), (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
  const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];

  // global squash / tilt / lift (logo space) about a low pivot
  const PIV = toLogo([1.2, 2.0]);
  function globalT(st) {
    const sy = st.sy ?? 1;
    const sx = sy ** -0.6;
    const a = rad(st.tilt ?? 0);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const lift = st.lift ?? 0;
    const dx = st.shift ?? 0;
    return ([x, y]) => {
      const u = (x - PIV[0]) * sx;
      const v = (y - PIV[1]) * sy;
      return [PIV[0] + u * c - v * s + dx, PIV[1] + u * s + v * c + lift];
    };
  }

  function build(st = {}) {
    const parts = staffParts(st);
    const T = globalT(st);
    return opt.order.map((role) => {
      const outline = parts[role].map(toLogo).map(T);
      return { outline, origin: centroid(outline), meta: { role } };
    });
  }

  return { build, staffParts, toLogo, K, P, G, spineFrame, echoFrame, strokeFrame, deform, opt, globalT };
}

/** Brush frames (logo space, NS samples) of the crescent pieces at a state, keyed by role. */
export function framesOf(clef, st = {}) {
  const { opt, toLogo, K } = clef;
  const out = {};
  const conv = (fr) => {
    const C = fr.C.map(toLogo);
    const r = resampleFrameLocal(C, fr.wl.map((v) => v * K), fr.wr.map((v) => v * K));
    return r;
  };
  opt.spine.forEach((run, k) => {
    if (k === 0) return;
    out[run.role] = conv(clef.spineFrame(k, st));
  });
  (opt.echoes || []).forEach((e) => (out[e.role] = conv(clef.echoFrame(e, st))));
  return out;
}
import { resampleFrame as resampleFrameLocal } from "./refined-lib.mjs";
