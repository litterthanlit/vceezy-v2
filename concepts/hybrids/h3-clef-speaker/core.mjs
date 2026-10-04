// Clef that is a speaker — core geometry (staff-space clef from the round-1
// brush clef, with its ball rebuilt as a speaker: surround ring + dust cap).
import * as Lb from "./lib.mjs";
const { NS, intrinsic, outlineFrom, mixF, logoFrame, align, wrap, rad, clamp, smooth, mix, centroid, curvatureCurve, cumLen, resampleOpen, pchip, brushBias, disc, area, boxOf, sdPoly, outlineOf, closedUnion, dotShape, resampleClosed, CX, CY } = Lb;

export const BASE = {
  headR: 0.62, // outer radius of the speaker ball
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
  cuts: [1.2, 2.95, 4.75], // neck | top | descent | tail
  seam: 0.33,
  fillet: 0.3,
  // speaker
  hole: { r: 0.4, e: [0, 0] }, // opening in the surround (radius, centre offset)
  capGap: 0.045, // dust cap sits this far inside the opening
  ringOv: 70, // the ring's tapered ends overlap this much (deg) at 3 o'clock
  sector: [150, 250], // the neck piece carries this much ring, so its crease is filleted
  dot: { x: 3.12, y: 0.5, r: 0.27, len: 1.12, tail: 1.5, peak: 0.6 },
  fire: { lam: 1.3, w: 0.3, drho: 0.75, seam: 0.14, gap: 0.3, lamFly: 0.5, flyDrho: 0.45 },
  pump: { outK: 0.15, inK: 0.2, ring: 0.04 },
  Y: [36, 559],
  hollow: [0.9, 0.25],
};

/**
 * The colon as the speaker's output. Each dot is a short brush stroke on a
 * circle about the speaker (the dust cap's centre). At rest it is a fat
 * teardrop: round head toward the axis, soft tail pointing away. Fired, the
 * same stroke runs out to a bigger circle, longer and thinner, and the two
 * halves overlap on the speaker's axis with tapered seams, so together they
 * are ONE seamless ")" shockwave (the colon becomes the logo's wave).
 *   f: −0.5 drawn in & fat … 0 rest … 1 kick (one ")") … 1.5 flying, thinning
 * u runs along a dot from its outer end (u = 0) to its axis end (u = 1).
 */
export function waveDot(P, side, f, n = 140, asFrame = false) {
  const d = P.dot;
  const fw = P.fire;
  const S = P.capE?.e ?? P.hole.e;
  const D = [d.x, side * d.y];
  const rho0 = Math.hypot(D[0] - S[0], D[1] - S[1]);
  const th0 = Math.atan2(D[1] - S[1], D[0] - S[0]);
  const e = clamp(f);
  const g = Math.max(0, f - 1);
  const ni = Math.min(0, f);
  const eP = smooth(0, 1, e); // centreline progress
  const eW = e ** 0.7; // width progress (thins early: it reads as a wave sooner)
  const lam0 = 2 * d.r * d.len * (1 + 0.3 * ni);
  const W0 = 2 * d.r * 0.98 * (1 - 0.3 * ni);
  const rho0i = rho0 + 0.4 * ni;
  const Lam = 2 * fw.lam + g * fw.lamFly;
  const rho1 = rho0 + fw.drho + g * fw.flyDrho;
  // the halves only fuse at the very end of the fire: below ~0.75 they are two
  // crescents meeting tip to tip across a hairline on the axis (a clean break,
  // never a pinched waist), then each contracts into its teardrop
  const o = mix(-fw.gap, 1, smooth(0.72, 1, e));
  const half = 0.5 + fw.seam * o;
  const tw = fw.seam * (o > 0 ? 1 : 0.85);
  const uPk = d.peak ?? 0.56;
  const C = [];
  const Wd = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const ar = th0 + side * (0.5 - u) * (lam0 / rho0i);
    const t = u * half; // position on the full shockwave, 0 = its outer tip
    const akk = side < 0 ? (t - 0.5) * (Lam / rho1) : (0.5 - t) * (Lam / rho1);
    const a = mix(ar, akk, eP);
    const r = mix(rho0i, rho1, eP);
    C.push([S[0] + r * Math.cos(a), S[1] + r * Math.sin(a)]);
    // rest: teardrop (round head at the axis end, soft tail outward); a true
    // semicircle profile (not sin^p, which goes squarish)
    const v = u < uPk ? (0.5 * u) / uPk : 0.5 + (0.5 * (u - uPk)) / (1 - uPk);
    const wr = W0 * (4 * clamp(v) * (1 - clamp(v))) ** (0.5 * mix(d.tail, 1, u));
    // kick: half of one crescent, tapered seam past the axis
    let wk = fw.w * Math.sin(Math.PI * Math.min(t, 0.5)) ** 0.75;
    if (t > half - tw) wk *= Math.cos((Math.PI / 2) * Math.min(1, (t - (half - tw)) / tw)) ** 0.8;
    Wd.push(mix(wr, wk, eW) * (1 - 0.55 * Math.min(1, g)));
  }
  if (asFrame) return { C, wl: Wd.map((w) => w / 2), wr: Wd.map((w) => w / 2) };
  return brushBias(C, (s) => Wd[Math.min(n, Math.round(s * n))], () => 0);
}

export function geometry(P) {
  const start = [(P.headR - P.w0 / 2) * Math.cos(rad(P.phi)), (P.headR - P.w0 / 2) * Math.sin(rad(P.phi))];
  const th0 = P.phi + 90 - 360;
  const main = curvatureCurve(start, th0, P.curve, 0.004);
  const L = cumLen(main).at(-1);
  const EXT = 2;
  const dir = [Math.cos(rad(th0)), Math.sin(rad(th0))];
  const lead = Array.from({ length: 400 }, (_, i) => [start[0] - dir[0] * EXT * (1 - i / 400), start[1] - dir[1] * EXT * (1 - i / 400)]);
  const N = 12000;
  const path = resampleOpen([...lead, ...main], N);
  const step = (L + EXT) / (N - 1);
  const idx = (s) => clamp(Math.round((s + EXT) / step), 0, N - 1);
  const sub = (sa, sb, n) => resampleOpen(path.slice(idx(sa), idx(sb) + 1), n);

  const [sMax, wMax] = P.width.at(-1);
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const capLen = (P.capK * decay(1)) / 2 / (L - sMax);
  const cap0 = 1 - capLen;
  const tailW = (d) => (d <= cap0 ? decay(d) : decay(cap0) * Math.max(0, Math.cos((Math.PI / 2) * ((d - cap0) / capLen))) ** P.capPow);
  const knotsT = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, cap0 - 0.02, cap0, cap0 + capLen * 0.5, cap0 + capLen * 0.8, cap0 + capLen * 0.95, 1];
  const W = pchip([...P.width, ...knotsT.map((d) => [sMax + d * (L - sMax), tailW(d)])]);
  const B = pchip(P.bias.map(([s, b]) => [Math.min(s, L), b]));

  const c = P.cuts;
  const ranges = [[0, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], L]];
  const seam = P.seam;
  const cosTaper = (x) => Math.cos((Math.PI / 2) * Math.min(1, x)) ** 0.8;
  function strokePiece(k, D = 0, n = 260, frame = false) {
    const [a, b] = ranges[k];
    const first = k === 0;
    const last = k === ranges.length - 1;
    const A = first ? a : a - seam;
    const Bn = last ? b : b + seam;
    const width = (u) => {
      const sr = A + (Bn - A) * u;
      let f = 1;
      if (!first && sr < a) f = Math.min(f, cosTaper((a - sr) / seam));
      if (!last && sr > b) f = Math.min(f, cosTaper((sr - b) / seam));
      return W(clamp(sr - D, 0, L)) * Math.max(0, f);
    };
    const bias = (u) => B(clamp(A + (Bn - A) * u - D, 0, L));
    const C = sub(A - D, Bn - D, n);
    if (!frame) return brushBias(C, width, bias);
    const u = (j) => j / (n - 1);
    return { C, wl: C.map((_, j) => (width(u(j)) / 2) * (1 + bias(u(j)))), wr: C.map((_, j) => (width(u(j)) / 2) * (1 - bias(u(j)))) };
  }

  // ---- the speaker ball -------------------------------------------------
  // outer: the clef's ball (circle, or a slight oval); opening: the cone's
  // mouth (circle or 3/4 ellipse, offset); cap: the dust cap inside it.
  const Ro = P.headR;
  const O = { rx: P.outer?.rx ?? Ro, ry: P.outer?.ry ?? Ro };
  const H = { rx: P.hole.rx ?? P.hole.r, ry: P.hole.ry ?? P.hole.r, e: P.hole.e };
  const Cp = P.capE ?? { rx: H.rx - P.capGap, ry: H.ry - P.capGap, e: H.e };
  const he = H.e;
  const ri = Math.min(H.rx, H.ry);
  const rayOuter = (dx, dy) => 1 / Math.sqrt((dx * dx) / (O.rx * O.rx) + (dy * dy) / (O.ry * O.ry));
  const rayHole = (dx, dy) => {
    const qa = (dx * dx) / (H.rx * H.rx) + (dy * dy) / (H.ry * H.ry);
    const qb = (dx * he[0]) / (H.rx * H.rx) + (dy * he[1]) / (H.ry * H.ry);
    const qc = (he[0] * he[0]) / (H.rx * H.rx) + (he[1] * he[1]) / (H.ry * H.ry) - 1;
    return (qb + Math.sqrt(qb * qb - qa * qc)) / qa;
  };
  const sdHole = (x, y) => (Math.hypot((x - he[0]) / H.rx, (y - he[1]) / H.ry) - 1) * ri;
  // ring = outer minus the opening, with a hairline slit at P.slit so it is one
  // simply-connected outline (the slit sits under the neck, so it never shows)
  const ringSector = (a0, a1, n = 220) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / n);
      const t = rayOuter(Math.cos(a), Math.sin(a));
      out.push([t * Math.cos(a), t * Math.sin(a)]);
    }
    for (let i = n; i >= 0; i--) {
      const a = rad(a0 + ((a1 - a0) * i) / n);
      const t = rayHole(Math.cos(a), Math.sin(a));
      out.push([t * Math.cos(a), t * Math.sin(a)]);
    }
    return out;
  };
  // No slit: the ring is one brush loop that runs a little past a full turn.
  // Its two ends taper to points (the logo's tips) and each lies wholly on
  // the other's full-width band at 3 o'clock (nonzero fill), so at rest it is
  // a seamless loop; in the transit those tips are what close around the cap.
  const E = P.ringOv / 2;
  const ringTaper = (phi) => {
    const x = phi < -E + E ? (-E + E - phi) / E : phi > 360 + E - E ? (phi - 360) / E : 0;
    return Math.cos((Math.PI / 2) * Math.min(1, x)) ** 0.8;
  };
  function ringBand(n) {
    const out = [];
    for (let j = 0; j < n; j++) {
      const phi = -E + ((360 + 2 * E) * j) / (n - 1);
      const a = rad(phi);
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const to = rayOuter(dx, dy);
      const ti = rayHole(dx, dy);
      out.push({ dx, dy, mid: (to + ti) / 2, half: ((to - ti) / 2) * ringTaper(phi) });
    }
    return out;
  }
  const rb = ringBand(760);
  const ring = [...rb.map((q) => [q.dx * (q.mid + q.half), q.dy * (q.mid + q.half)]), ...rb.reverse().map((q) => [q.dx * (q.mid - q.half), q.dy * (q.mid - q.half)])];
  // neck piece = neck stroke ∪ a sector of ring, crease filleted like the classic ball/neck
  const neck = strokePiece(0);
  const sector = ringSector(P.sector[0], P.sector[1], 160);
  const head0 = closedUnion([(x, y) => sdPoly(x, y, sector), (x, y) => sdPoly(x, y, neck)], boxOf([...neck, ...sector]), P.fillet, 0.006);
  // the neck starts inside the ball: cut the opening back out so the cone's mouth stays clean
  const head = outlineOf((x, y) => Math.max(sdPoly(x, y, head0), -sdHole(x, y)), boxOf(head0), 0.006);
  const cap = Array.from({ length: 220 }, (_, i) => {
    const a = (i / 220) * 2 * Math.PI;
    return [Cp.e[0] + Cp.rx * Math.cos(a), Cp.e[1] + Cp.ry * Math.sin(a)];
  });

  const d = P.dot;
  const dHi = [d.x, -d.y];
  const dLo = [d.x, d.y];
  return {
    head, ring, cap,
    strokes: [1, 2, 3].map((k) => strokePiece(k)),
    dotHi: waveDot(P, -1, 0),
    dotLo: waveDot(P, 1, 0),
    strokePiece, ranges, L, Ro, ri, he, Cp, H, O, dHi, dLo, path, idx, rayOuter, rayHole, ringBand,
  };
}

// logo order [L0, R0, L1, R1, L2, R2, L3, R3]
export const ROLE = ["neck", "dotLo", "tail", "dotHi", "ring", "descent", "cap", "top"];

export function make(over = {}) {
  const P = { ...BASE, ...over, pump: { ...BASE.pump, ...(over.pump || {}) }, hole: { ...BASE.hole, ...(over.hole || {}) }, dot: { ...BASE.dot, ...(over.dot || {}) }, fire: { ...BASE.fire, ...(over.fire || {}) } };
  const G = geometry(P);
  const SH = { neck: G.head, ring: G.ring, cap: G.cap, top: G.strokes[0], descent: G.strokes[1], tail: G.strokes[2], dotHi: G.dotHi, dotLo: G.dotLo };
  const bb = boxOf(Object.values(SH).flat());
  const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
  const OFF = [CX - ((bb[0] + bb[1]) / 2) * K, (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
  const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];
  const pieces = () => ROLE.map((role) => {
    const outline = SH[role].map(toLogo);
    return { outline, origin: centroid(outline), meta: { role } };
  });
  return { P, G, K, OFF, toLogo, SH, pieces, ROLE };
}

// ------------------------------------------------------------------ hold motion
/**
 * The hold is parametric (what a runtime point()/frame() hook computes):
 *   sy, tilt, lift  whole-glyph thump about a low pivot (squash & stretch)
 *   cone            dust-cap excursion: − sucked in (gap opens), + punched out (fills the opening)
 *   surround        ring swell
 *   fire            the colon: 0 dots → 1 one ")" shockwave → >1 flying/thinning; < 0 drawn in
 *   tail            the tail rings like a plucked string
 */
export function hold(M) {
  const { P, G, K, toLogo } = M;
  const PIVOT = [CX, CY + 70];
  const ball = toLogo([0, 0]);
  const capC = toLogo(G.Cp.e);
  const Ro = G.Ro * K;
  // tail frame
  const tA = toLogo(G.path[G.idx(G.ranges[3][0])]);
  const tE = toLogo(G.path[G.idx(G.L)]);
  const tLen = Math.hypot(tE[0] - tA[0], tE[1] - tA[1]);
  const tDir = [(tE[0] - tA[0]) / tLen, (tE[1] - tA[1]) / tLen];
  const TN = [tDir[1], -tDir[0]]; // out of the curl (down-left side)
  function A(q, px, py) {
    const sy = q.sy ?? 1;
    const sx = sy ** -0.5;
    const a = rad(q.tilt ?? 0);
    const u = (px - PIVOT[0]) * sx;
    const v = (py - PIVOT[1]) * sy;
    return [PIVOT[0] + u * Math.cos(a) - v * Math.sin(a) + (q.dx ?? 0), PIVOT[1] + u * Math.sin(a) + v * Math.cos(a) + (q.lift ?? 0)];
  }
  // rigid (round-preserving) motion of a sub-part about its own centre c, scaled by k
  function rigid(q, c, k, px, py, shift = [0, 0]) {
    const sy = q.sy ?? 1;
    const g = Math.sqrt(sy ** 0.3);
    const a = rad(q.tilt ?? 0);
    const cc = A(q, c[0] + shift[0], c[1] + shift[1]);
    const u = (px - c[0]) * g * k;
    const v = (py - c[1]) * g * k;
    return [cc[0] + u * Math.cos(a) - v * Math.sin(a), cc[1] + u * Math.sin(a) + v * Math.cos(a)];
  }
  // the cap rides the cone along the speaker axis: out = toward the dots and
  // bigger (the white ")" closes), in = sunk back and smaller (it opens)
  const capK = (q) => 1 + (q.cone ?? 0) * (q.cone > 0 ? P.pump.outK : P.pump.inK);
  const ringK = (q) => 1 + Math.max(0, q.cone ?? 0) * P.pump.ring + (q.surround ?? 0);
  const capR = G.Cp.rx * K;
  const anchor = [capC[0] - capR, capC[1]]; // the cap is hinged at its left edge, where it overlaps the surround
  // the speaker (surround + cap) moves as one rigid unit with the head's local scale
  function head(q, px, py, cap) {
    const sy = q.sy ?? 1;
    const gk = sy ** 0.25;
    const a = rad(q.tilt ?? 0);
    const rk = ringK(q);
    let lx, ly;
    if (cap) {
      const k = capK(q);
      lx = (anchor[0] - ball[0]) * rk + (px - anchor[0]) * rk * k;
      ly = (anchor[1] - ball[1]) * rk + (py - anchor[1]) * rk * k;
    } else {
      lx = (px - ball[0]) * rk;
      ly = (py - ball[1]) * rk;
    }
    const c0 = A(q, ball[0], ball[1]);
    return [c0[0] + gk * (lx * Math.cos(a) - ly * Math.sin(a)), c0[1] + gk * (lx * Math.sin(a) + ly * Math.cos(a))];
  }
  function point(role, x, y, q) {
    if (role === "cap") return head(q, x, y, true);
    if (role === "ring") return head(q, x, y, false);
    // every stroke point near the speaker blends from its rigid motion into the
    // glyph's squash by distance, so seams (neck/top) never shear apart
    const w = smooth(Ro * 1.0, Ro * 2.3, Math.hypot(x - ball[0], y - ball[1]));
    const r = w < 1 ? head(q, x, y, false) : null;
    let px = x;
    let py = y;
    if (role === "tail" && q.tail) {
      const u = ((x - tA[0]) * tDir[0] + (y - tA[1]) * tDir[1]) / tLen;
      const amp = q.tail * 0.3 * K * smooth(0.05, 1.05, u) ** 1.5;
      px += TN[0] * amp;
      py += TN[1] * amp;
    }
    const f = A(q, px, py);
    return r ? [mix(r[0], f[0], w), mix(r[1], f[1], w)] : f;
  }
  return function build(q = {}) {
    return M.pieces().map((p) => {
      const role = p.meta.role;
      if (role === "dotHi" || role === "dotLo") {
        const pts = waveDot(P, role === "dotHi" ? -1 : 1, q.fire ?? 0).map(toLogo).map(([x, y]) => A(q, x, y));
        return { ...p, outline: pts };
      }
      return { ...p, outline: p.outline.map(([x, y]) => point(role, x, y, q)) };
    });
  };
}

// ------------------------------------------------------------------ transit
/**
 * Logo → clef. Every in-flight piece is a brush stroke rebuilt in brush space
 * (length, turning, widths — round-1's machinery), so it stays a crisp
 * crescent in every frame. Left logo arcs build the speaker; right arcs build
 * the curl; the two outer right waves restack into ONE ")" shockwave and then
 * condense into the colon (the hold's own fire parameter run backwards).
 */
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const nearA = (a, ref) => {
  while (a - ref > Math.PI) a -= 2 * Math.PI;
  while (a - ref < -Math.PI) a += 2 * Math.PI;
  return a;
};

function outlineSafe(f, M, H) {
  const n = f.wl.length;
  const ds = f.Lam / (n - 1);
  const wl = f.wl.slice();
  const wr = f.wr.slice();
  for (let j = 1; j < n - 1; j++) {
    const k = f.tau[j - 1] / ds; // signed curvature at sample j (+ = turning right, centre on the left side)
    if (Math.abs(k) < 1e-9) continue;
    const rMax = 0.85 / Math.abs(k);
    if (k > 0) wl[j] = Math.min(wl[j], rMax);
    else wr[j] = Math.min(wr[j], rMax);
  }
  return outlineFrom({ ...f, wl, wr }, M, H);
}

/** A logo crescent's brush form, with its ends eased to true points (the logo's tips are blunt bullets). */
function logoForm(logo) {
  const f = logoFrame(logo);
  const n = f.wl.length;
  const env = (j) => Math.sin((Math.PI * j) / (n - 1)) ** 0.35;
  return intrinsic({ C: f.C, wl: f.wl.map((w, j) => w * env(j)), wr: f.wr.map((w, j) => w * env(j)) });
}

export function makeTransit(M, CFG) {
  const { P, G, K, toLogo, ROLE: roles } = M;
  const fr = ({ C, wl, wr }) => ({ C: C.map(toLogo), wl: wl.map((v) => v * K), wr: wr.map((v) => v * K) });
  const rev = (f) => ({ C: [...f.C].reverse(), wl: [...f.wr].reverse(), wr: [...f.wl].reverse() });
  const ball = toLogo([0, 0]);
  function ringFrame() {
    const rb = G.ringBand(NS);
    return { C: rb.map((q) => toLogo([q.dx * q.mid, q.dy * q.mid])), wl: rb.map((q) => q.half * K), wr: rb.map((q) => q.half * K) };
  }
  function lensF(c, r, H, len) {
    const tau = new Array(NS - 2).fill(rad(70) / (NS - 2));
    const w = Array.from({ length: NS }, (_, j) => r * 1.02 * Math.sin((Math.PI * j) / (NS - 1)) ** 0.55);
    return { Lam: len * r, tau, wl: w, wr: w.slice(), M: c, H };
  }
  const dstOf = (role) => {
    if (role === "neck") return intrinsic(fr(G.strokePiece(0, 0, NS, true)));
    if (role === "top") return intrinsic(fr(G.strokePiece(1, 0, NS, true)));
    if (role === "descent") return intrinsic(fr(G.strokePiece(2, 0, NS, true)));
    if (role === "tail") return intrinsic(fr(G.strokePiece(3, 0, NS, true)));
    if (role === "ring") return intrinsic(ringFrame());
    if (role === "dotHi") return intrinsic(fr(waveDot(P, -1, CFG.fA, NS - 1, true)));
    if (role === "dotLo") return intrinsic(rev(fr(waveDot(P, 1, CFG.fA, NS - 1, true))));
    if (role === "cap") return lensF(toLogo(G.Cp.e), G.Cp.rx * K, CFG.capH, 2.0);
  };
  const plans = new Map();
  function plan(i, logo, target) {
    if (plans.has(i)) return plans.get(i);
    const role = roles[i];
    const c = CFG.pieces[role];
    const src = logoForm(logo);
    const dst = dstOf(role);
    const srcOut = outlineSafe(src, src.M, src.H);
    const dstOut = outlineSafe(dst, dst.M, dst.H);
    let dH = nearA(dst.H, src.H) - src.H;
    if (c.rot > 0 && dH < 0) dH += 2 * Math.PI;
    if (c.rot < 0 && dH > 0) dH -= 2 * Math.PI;
    const dot = role === "dotHi" || role === "dotLo";
    const pl = {
      role, c, src, dst, dH, dot,
      logoA: align(srcOut, resampleClosed(logo, srcOut.length)),
      endT: align(dstOut, resampleClosed(target, dstOut.length)),
    };
    plans.set(i, pl);
    return pl;
  }
  return function transit(pIn, logo, target, i) {
    const p = clamp(pIn) * (CFG.clock ?? 1);
    const pl = plan(i, logo, target);
    const c = pl.c;
    const [f0, f1] = c.win;
    if (p <= f0) return logo;
    if (pl.role === "cap") {
      if (p >= f1) return target;
      const u = clamp((p - f0) / (f1 - f0));
      const w = smooth(0, 1, u);
      const disc = align(logo, resampleClosed(target, logo.length));
      const c0 = centroid(logo);
      const c1 = centroid(disc);
      const k = 1 - (c.seed ?? 0.5) * Math.sin(Math.PI * w);
      const e = easeIO(u);
      const cc = [mix(c0[0], c1[0], e), mix(c0[1], c1[1], e)];
      return logo.map((q, j) => {
        const x = mix(q[0] - c0[0], disc[j][0] - c1[0], w) * k;
        const y = mix(q[1] - c0[1], disc[j][1] - c1[1], w) * k;
        return [cc[0] + x, cc[1] + y];
      });
    }
    if (pl.dot) {
      // phase B: the shockwave condenses into the dot (fire runs fA → 0)
      const [b0, b1] = c.condense;
      if (p >= b1) return target;
      if (p >= f1) {
        const f = CFG.fA * (1 - smooth(b0 - (b0 - f1), b1, p) ** 1);
        const side = pl.role === "dotHi" ? -1 : 1;
        const o = resampleClosed(waveDot(P, side, f).map(toLogo), pl.endT.length);
        return align(pl.endT, o);
      }
    } else if (p >= f1) return target;
    const u = clamp((p - f0) / (f1 - f0));
    const e = easeIO(u);
    const beta = smooth(c.shape?.[0] ?? 0.08, c.shape?.[1] ?? 0.85, u);
    const f0m = mixF(pl.src, pl.dst, beta, smooth(0, 0.5, u));
    // in flight every piece is a crescent with true pointed tips (the seams'
    // short bullet ends only belong to the landed, overlapping pieces)
    const gam = 0.6 * (1 - smooth(0.55, 0.92, u)) * smooth(0, 0.12, u);
    const nW = f0m.wl.length;
    const env = (j) => Math.sin((Math.PI * j) / (nW - 1)) ** gam;
    const f = gam > 0 ? { ...f0m, wl: f0m.wl.map((w, j) => w * env(j)), wr: f0m.wr.map((w, j) => w * env(j)) } : f0m;
    // centre on a bent path (quadratic Bezier, control point pushed sideways by `bend`)
    const A0 = pl.src.M;
    const A1 = pl.dst.M;
    const mid = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2];
    const dl = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) || 1;
    const nrm = [-(A1[1] - A0[1]) / dl, (A1[0] - A0[0]) / dl];
    const Q = [mid[0] + nrm[0] * (c.bend ?? 0), mid[1] + nrm[1] * (c.bend ?? 0)];
    const ep = c.pathEase === "out" ? 1 - (1 - u) ** 3 : e;
    const Mx = (1 - ep) ** 2 * A0[0] + 2 * (1 - ep) * ep * Q[0] + ep * ep * A1[0];
    const My = (1 - ep) ** 2 * A0[1] + 2 * (1 - ep) * ep * Q[1] + ep * ep * A1[1];
    const er = c.rotEase === "out" ? 1 - (1 - u) ** 2.5 : e;
    const H = pl.src.H + pl.dH * er;
    // a size dip mid-flight (keeps big crescents clear of their neighbours)
    const dip = 1 - (c.dip ?? 0) * Math.sin(Math.PI * u);
    const ff = dip === 1 ? f : { ...f, Lam: f.Lam * dip, wl: f.wl.map((w) => w * dip), wr: f.wr.map((w) => w * dip) };
    let pts = outlineSafe(ff, [Mx, My], H);
    // leave the exact logo, land on the exact target
    const a = 1 - smooth(0, 0.14, u);
    if (a > 0) pts = pts.map((q, j) => [mix(q[0], pl.logoA[j][0], a), mix(q[1], pl.logoA[j][1], a)]);
    if (!pl.dot) {
      const b = smooth(c.land ?? 0.78, 1, u);
      if (b > 0) pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
    }
    return pts;
  };
}
