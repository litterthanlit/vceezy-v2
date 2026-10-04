// V1 — clef whose ball is a front-facing speaker: a solid dust cap inside a
// ring formed by the clef stroke's own start "(" and a thin ")" lip.
import * as L from "./lib.mjs";
const { rad, clamp, smooth, mix, centroid, curvatureCurve, cumLen, resampleOpen, pchip, brushBias, disc, boxOf, dotShape, CX, CY } = L;

export const DEF = {
  capR: 0.36,
  gap: 0.085,
  capOff: [0, 0], // cap offset (staff) — perspective hint
  a0: 100, // stroke start tip angle on the ring (deg, screen cw, 90 = bottom)
  a1: 222, // where the stroke starts to leave the ring circle
  blend: 0.45, // curvature blend length from ring into curl
  curl: [
    [1.3, 58, 50],
    [1.6, 50, 30],
    [1.6, 30, 22],
    [1.75, 20, 32],
  ],
  // width knots relative to ring length (s in staff): start tip → heavy lip → thin top → heavy down-stroke
  wLip: 0.3,
  wTop: 0.17,
  wDown: 0.62,
  sTop: 0.75, // past the ring, where it's lightest
  sDown: 2.55, // past the ring, heaviest
  taper: 1.7,
  capK: 3.2,
  capPow: 0.75,
  lip: { w: 0.17, b0: null, b1: 80, tipGap: 0.07 }, // right lip ")"
  cuts: [0.0, 1.55, 3.05], // past ring end: S1 | S2 | S3 | S4 (S1 ends at ring+cuts[0])
  seam: 0.33,
  dot: { x: 3.05, y: 0.52, r: 0.27, tear: 0.3 },
  hollow: [1.0, 0.3],
  Y: [36, 559],
};

export function geometry(P = DEF) {
  const r0 = P.capR + P.gap;
  const kRing = 180 / Math.PI / r0;
  const ringLen = rad(P.a1 - P.a0) * r0;
  const start = [r0 * Math.cos(rad(P.a0)), r0 * Math.sin(rad(P.a0))];
  const th0 = P.a0 + 90;
  const segs = [[ringLen, kRing, kRing], [P.blend, kRing, P.curl[0][1]], ...P.curl];
  const main = curvatureCurve(start, th0, segs, 0.004);
  const Lt = cumLen(main).at(-1);
  const N = 12000;
  const path = resampleOpen(main, N);
  const step = Lt / (N - 1);
  const idx = (s) => clamp(Math.round(s / step), 0, N - 1);
  const sub = (sa, sb, n) => resampleOpen(path.slice(idx(sa), idx(sb) + 1), n);
  const R = ringLen; // ring end in s

  // width: tip → heavy lip → lightest over the top → heaviest down-stroke → logo taper
  const sMax = R + P.sDown;
  const wMax = P.wDown;
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const capLen = (P.capK * decay(1)) / 2 / (Lt - sMax);
  const cap0 = 1 - capLen;
  const tailW = (d) => (d <= cap0 ? decay(d) : decay(cap0) * Math.max(0, Math.cos((Math.PI / 2) * ((d - cap0) / capLen))) ** P.capPow);
  const knotsT = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, cap0 - 0.02, cap0, cap0 + capLen * 0.5, cap0 + capLen * 0.8, cap0 + capLen * 0.95, 1];
  const tipCap = (u) => P.wLip * Math.sin((Math.PI / 2) * u) ** 0.75;
  const W = pchip([
    [0, 0],
    [R * 0.06, tipCap(0.25)],
    [R * 0.14, tipCap(0.55)],
    [R * 0.26, tipCap(0.85)],
    [R * 0.5, P.wLip],
    [R * 0.85, P.wLip * 0.95],
    [R + P.sTop, P.wTop],
    [R + (P.sTop + P.sDown) / 2, (P.wTop + P.wDown) * 0.55],
    [sMax, wMax],
    ...knotsT.map((d) => [sMax + d * (Lt - sMax), tailW(d)]),
  ]);
  // bias −1 = the path is the stroke's inner edge (width grows outward): the cone opening stays a true circle
  const B = pchip([
    [0, -1],
    [R, -1],
    [R + P.sTop, -0.85],
    [sMax, -0.55],
    [Lt * 0.92, -0.2],
    [Lt, 0],
  ]);

  const cuts = [R + P.cuts[0], R + P.cuts[1], R + P.cuts[2]];
  const ranges = [[0, cuts[0]], [cuts[0], cuts[1]], [cuts[1], cuts[2]], [cuts[2], Lt]];
  const seam = P.seam;
  const cosT = (x) => Math.cos((Math.PI / 2) * Math.min(1, x)) ** 0.8;
  function strokePiece(k, n = 300) {
    const [a, b] = ranges[k];
    const first = k === 0;
    const last = k === ranges.length - 1;
    const A = first ? a : a - seam;
    const Bn = last ? b : b + seam;
    const width = (u) => {
      const sr = A + (Bn - A) * u;
      let f = 1;
      if (!first && sr < a) f = Math.min(f, cosT((a - sr) / seam));
      if (!last && sr > b) f = Math.min(f, cosT((sr - b) / seam));
      return W(clamp(sr, 0, Lt)) * Math.max(0, f);
    };
    const bias = (u) => B(clamp(A + (Bn - A) * u, 0, Lt));
    return brushBias(sub(A, Bn, n), width, bias);
  }

  // inner edge polyline of the stroke near the ring, to place the lip's top tip
  const strokes = [0, 1, 2, 3].map((k) => strokePiece(k));

  // right lip ")": inner edge on r0, from b0 (tucked under the stroke) round to b1 (bottom)
  const lp = P.lip;
  let b0 = lp.b0;
  if (b0 == null) {
    // first angle past a1 where the lip's centre-of-tip clears the stroke by tipGap
    const near = strokes[0].concat(strokes[1]);
    const dist = (q) => Math.min(...near.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1])));
    for (b0 = P.a1; b0 < P.a1 + 90; b0 += 0.5) {
      const q = [r0 * Math.cos(rad(b0)), r0 * Math.sin(rad(b0))];
      if (dist(q) >= lp.tipGap) break;
    }
  }
  const b1 = lp.b1 + 360;
  const lipC = Array.from({ length: 241 }, (_, i) => {
    const a = rad(b0 + ((b1 - b0) * i) / 240);
    return [r0 * Math.cos(a), r0 * Math.sin(a)];
  });
  const peak = (360 - b0) / (b1 - b0); // heaviest at 3 o'clock
  const lipW = (s) => {
    const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
    return lp.w * Math.sin(Math.PI * clamp(u)) ** 0.75;
  };
  const lip = brushBias(lipC, lipW, () => -1);

  const cap = disc(P.capOff, P.capR, 200);
  const d = P.dot;
  const lean = (q) => (Math.atan2(P.hollow[1] - q[1], P.hollow[0] - q[0]) * 180) / Math.PI;
  const dHi = [d.x, -d.y];
  const dLo = [d.x, d.y];
  return {
    strokes, lip, cap,
    dotHi: dotShape(dHi, d.r, d.tear, lean(dHi)),
    dotLo: dotShape(dLo, d.r, d.tear, lean(dLo)),
    dHi, dLo, r0, b0, ringLen, Lt, ranges, path, W, B,
  };
}

export function make(P = DEF) {
  const G = geometry(P);
  const all = [...G.strokes, G.lip, G.cap, G.dotHi, G.dotLo].flat();
  const bb = boxOf(all);
  const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
  const OFF = [CX - ((bb[0] + bb[1]) / 2) * K, (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
  const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];
  const SH = { s1: G.strokes[0], s2: G.strokes[1], s3: G.strokes[2], s4: G.strokes[3], lip: G.lip, cap: G.cap, dotHi: G.dotHi, dotLo: G.dotLo };
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  const ROLE = ["s4", "dotLo", "s2", "dotHi", "cap", "s3", "s1", "lip"];
  const pieces = () => ROLE.map((role) => {
    const outline = SH[role].map(toLogo);
    return { outline, origin: centroid(outline), meta: { role } };
  });
  return { G, K, toLogo, pieces, ROLE };
}

const M = make();
export default { pieces: M.pieces };
