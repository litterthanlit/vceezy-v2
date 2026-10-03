/**
 * Logo morph data.
 *
 * The logo is 8 crescents. Each morph target (waveform, bass, cassette) is
 * also drawn as exactly 8 brush shapes, in the same 1341×595 space. Every
 * shape — logo and target — is resampled to N points spaced evenly along its
 * outline, then each target shape is rotated/reversed to line up with its
 * logo crescent so the interpolation never twists.
 *
 * Piece order matches the logo SVG: [L0, R0, L1, R1, L2, R2, L3, R3]
 * (L0 = outermost left arc, L3 = innermost left arc).
 */
import { readFileSync } from "node:fs";

export const N = 128;

// ---- logo sampling --------------------------------------------------------

/** Parse an absolute M/L/C/Z path into a dense polyline. */
function flattenPath(d) {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  const pts = [];
  let i = 0;
  let cur = [0, 0];
  let cmd = "";
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLCZ]/i.test(tokens[i])) cmd = tokens[i++];
    if (cmd === "M") {
      cur = [num(), num()];
      pts.push(cur);
      cmd = "L"; // implicit lineto after moveto
    } else if (cmd === "L") {
      const p = [num(), num()];
      for (let k = 1; k <= 24; k++) pts.push([cur[0] + ((p[0] - cur[0]) * k) / 24, cur[1] + ((p[1] - cur[1]) * k) / 24]);
      cur = p;
    } else if (cmd === "C") {
      const c1 = [num(), num()];
      const c2 = [num(), num()];
      const p = [num(), num()];
      for (let k = 1; k <= 48; k++) {
        const t = k / 48;
        const u = 1 - t;
        pts.push([
          u * u * u * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p[0],
          u * u * u * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p[1],
        ]);
      }
      cur = p;
    } else if (cmd === "Z") {
      // closing segment is handled by treating the outline as a loop
    } else {
      throw new Error(`unsupported path command ${cmd}`);
    }
  }
  return pts;
}

/** Resample a closed polyline to n points evenly spaced by arc length. */
function resampleClosed(poly, n = N) {
  const loop = [...poly, poly[0]];
  const cum = [0];
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = cum[cum.length - 1];
  const out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (cum[j] < target) j++;
    const seg = cum[j] - cum[j - 1] || 1;
    const t = (target - cum[j - 1]) / seg;
    out.push([loop[j - 1][0] + (loop[j][0] - loop[j - 1][0]) * t, loop[j - 1][1] + (loop[j][1] - loop[j - 1][1]) * t]);
  }
  return out;
}

const signedArea = (pts) => pts.reduce((a, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return a + p[0] * q[1] - q[0] * p[1];
}, 0) / 2;

/** Rotate/reverse `pts` so point k lines up with ref[k] (least total travel). */
function align(ref, pts) {
  let cand = pts;
  if (Math.sign(signedArea(ref)) !== Math.sign(signedArea(pts))) cand = [...pts].reverse();
  let best = Infinity;
  let bestShift = 0;
  for (let s = 0; s < cand.length; s++) {
    let sum = 0;
    for (let k = 0; k < cand.length; k++) {
      const p = cand[(k + s) % cand.length];
      sum += (p[0] - ref[k][0]) ** 2 + (p[1] - ref[k][1]) ** 2;
    }
    if (sum < best) {
      best = sum;
      bestShift = s;
    }
  }
  return cand.map((_, k) => cand[(k + bestShift) % cand.length]);
}

// ---- brush strokes in logo space -----------------------------------------

/**
 * Outline of a stroke along an open centreline whose width follows
 * `width(s)` for s in [0, 1] of its length. Width 0 at an end = pointed tip,
 * which is how every logo crescent ends.
 */
function brush(centre, width) {
  const cum = [0];
  for (let i = 1; i < centre.length; i++) cum.push(cum[i - 1] + Math.hypot(centre[i][0] - centre[i - 1][0], centre[i][1] - centre[i - 1][1]));
  const total = cum[cum.length - 1];
  const left = [];
  const right = [];
  centre.forEach((p, i) => {
    const a = centre[Math.max(i - 1, 0)];
    const b = centre[Math.min(i + 1, centre.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const w = width(cum[i] / total) / 2;
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...left, ...right.reverse()];
}

/** Swell profile: 0 at both ends, `max` in the middle, logo-like taper. */
const swell = (max, min = 0, power = 0.7) => (s) => min + (max - min) * Math.sin(Math.PI * s) ** power;

const line = (a, b, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]);

/** Points along a circular arc, degrees clockwise on screen (0 = right). */
const arc = (c, r, a0, a1, steps = 160) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  });

/** Open polyline through corner points with rounded corners of radius r. */
function roundedPath(points, r, steps = 24) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [p0, p1, p2] = [points[i - 1], points[i], points[i + 1]];
    const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const a = [p1[0] + ((p0[0] - p1[0]) / d0) * r, p1[1] + ((p0[1] - p1[1]) / d0) * r];
    const b = [p1[0] + ((p2[0] - p1[0]) / d2) * r, p1[1] + ((p2[1] - p1[1]) / d2) * r];
    out.push(...line(out[out.length - 1], a, 40).slice(1));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
    }
  }
  out.push(...line(out[out.length - 1], points[points.length - 1], 40).slice(1));
  return out;
}

const mirrorX = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);

// Logo centre (midpoint of the arcs' bounding box)
const CX = 667;
const CY = 281.5;

// Pieces in spatial order left -> right, as indices into the logo order.
// [L0, L1, L2, L3, R3, R2, R1, R0]
const SPATIAL = [0, 2, 4, 6, 7, 5, 3, 1];

// ---- targets --------------------------------------------------------------

/** Waveform: eight swelled bars; they dance at runtime by scaling in y. */
function waveform() {
  const heights = [170, 290, 380, 250, 330, 380, 270, 160];
  const pieces = new Array(8);
  SPATIAL.forEach((logoIdx, i) => {
    const x = 148 + i * 149;
    const h = heights[i];
    pieces[logoIdx] = {
      outline: brush(line([x, CY - h / 2], [x, CY + h / 2]), swell(72, 0, 0.55)),
      origin: [x, CY],
    };
  });
  return pieces;
}

/** Bass: the flattened arcs round up into a woofer cone that thumps. */
function bass() {
  const rings = [
    { r: 186, w: 44 },
    { r: 136, w: 38 },
    { r: 88, w: 34 },
    { r: 42, w: 32 },
  ];
  const pieces = new Array(8);
  rings.forEach(({ r, w }, ring) => {
    const right = brush(arc([CX, CY], r, -84, 84), swell(w, 0, 0.6));
    pieces[ring * 2] = { outline: mirrorX(right, CX), origin: [CX, CY] };
    pieces[ring * 2 + 1] = { outline: right, origin: [CX, CY] };
  });
  return pieces;
}

/** Cassette: body, a tape window, and two reels that spin at runtime. */
function cassette() {
  const top = 112;
  const bottom = 452;
  const left = 362;
  const reelY = 262;
  const reelR = 40;
  const reelL = [CX - 112, reelY];
  const reelR_ = [CX + 112, reelY];

  /** Left half of a rounded rectangle, drawn from top-centre to bottom-centre. */
  const bracket = (x, y0, y1, r, w) =>
    brush(
      roundedPath(
        [
          [CX, y0],
          [x, y0],
          [x, y1],
          [CX, y1],
        ],
        r
      ),
      swell(w, 0, 0.5)
    );

  const bodyLeft = bracket(left, top, bottom, 52, 42);
  const windowLeft = bracket(CX - 212, 186, 338, 40, 22);
  const reel = (c) => ({
    l: brush(arc(c, reelR, 98, 262), swell(26, 0, 0.4)),
    r: brush(arc(c, reelR, -82, 82), swell(26, 0, 0.4)),
  });
  const rl = reel(reelL);
  const rr = reel(reelR_);

  const pieces = new Array(8);
  pieces[0] = { outline: bodyLeft, origin: [CX, CY] }; // L0
  pieces[1] = { outline: mirrorX(bodyLeft, CX), origin: [CX, CY] }; // R0
  pieces[2] = { outline: rl.l, origin: reelL, spin: true }; // L1
  pieces[4] = { outline: rl.r, origin: reelL, spin: true }; // L2
  pieces[5] = { outline: rr.l, origin: reelR_, spin: true }; // R2
  pieces[3] = { outline: rr.r, origin: reelR_, spin: true }; // R1
  pieces[6] = { outline: windowLeft, origin: [CX, CY] }; // L3
  pieces[7] = { outline: mirrorX(windowLeft, CX), origin: [CX, CY] }; // R3
  return pieces;
}

// ---- build ----------------------------------------------------------------

const round1 = (n) => Math.round(n * 10) / 10;
const flat = (pts) => pts.flatMap(([x, y]) => [round1(x), round1(y)]);

export function buildLogoMorph(logoSvgPath) {
  const svg = readFileSync(logoSvgPath, "utf8");
  const exact = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  if (exact.length !== 8) throw new Error(`expected 8 logo paths, found ${exact.length}`);

  const logo = exact.map((d) => resampleClosed(flattenPath(d)));

  const targets = { waveform: waveform(), bass: bass(), cassette: cassette() };
  const built = {};
  for (const [name, pieces] of Object.entries(targets)) {
    built[name] = pieces.map((piece, i) => ({
      pts: flat(align(logo[i], resampleClosed(piece.outline))),
      origin: piece.origin.map(round1),
      ...(piece.spin ? { spin: true } : {}),
    }));
  }
  return { exact, logo: logo.map(flat), targets: built };
}
