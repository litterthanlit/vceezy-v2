// Variant C2 — one-stroke 808, refined: lands on the axis with a pointed
// tip, swings through a huge first cycle and glides down in pitch while the
// weight bleeds into a hairline tail. Calligraphic contrast (horizontal
// nib, like the logo's crescents): heavy on the steep swings, lighter over
// the crests. Cut into 8 pieces whose ends taper inside their neighbours, so
// the held stroke is seamless and every piece flies as a pointed crescent.
import { CX, CY, SPATIAL, tumble, clamp01 } from "./lib.mjs";

export const BASE = {
  x0: 70, x1: 1280, halves: 3.5, glide: 1.6, A0: 240, tau: 0.75,
  W: 84, attack: 0.16, tail: 1.1, nib: 0.55, ov: 0.03, dy: 0,
};

function wave(P) {
  const n = 1600;
  const r = 1 / P.glide;
  const PH = P.halves * Math.PI;
  const k = PH / (1 - (1 - r) / 2);
  const raw = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const ph = k * (t - ((1 - r) * t * t) / 2);
    raw.push([P.x0 + (P.x1 - P.x0) * t, -Math.exp(-t / P.tau) * Math.sin(ph)]);
  }
  const ys = raw.map((p) => p[1]);
  const top = Math.min(...ys);
  const bot = Math.max(...ys);
  const sc = P.A0 / -top;
  const mid = ((top + bot) / 2) * sc;
  return raw.map(([x, y]) => [x, CY + y * sc - mid + P.dy]);
}

/** Outline of centre[a..b] with width w(index) (index into the full centreline). */
function strokeRange(centre, w, a, b) {
  const L = [];
  const R = [];
  for (let i = a; i <= b; i++) {
    const p = centre[i];
    const q0 = centre[Math.max(i - 1, 0)];
    const q1 = centre[Math.min(i + 1, centre.length - 1)];
    const len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
    const nx = -(q1[1] - q0[1]) / len;
    const ny = (q1[0] - q0[0]) / len;
    const h = w(i) / 2;
    L.push([p[0] + nx * h, p[1] + ny * h]);
    R.push([p[0] - nx * h, p[1] - ny * h]);
  }
  return [...L, ...R.reverse()];
}

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const c = wave(P);
  const cum = [0];
  for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const total = cum[cum.length - 1];
  const S = cum.map((v) => v / total);
  const steep = c.map((p, i) => {
    const q0 = c[Math.max(i - 1, 0)];
    const q1 = c[Math.min(i + 1, c.length - 1)];
    return Math.abs(q1[1] - q0[1]) / (Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1); // |sin(direction)|
  });
  const global = (i) => {
    const s = S[i];
    const land = clamp01(s / P.attack) ** 0.55;
    const fade = (1 - s) ** P.tail;
    return P.W * land * fade * (1 - P.nib + P.nib * steep[i] ** 1.3);
  };
  const idx = (s) => {
    let j = 0;
    while (j < S.length - 1 && S[j] < s) j++;
    return j;
  };
  const bounds = o.bounds || Array.from({ length: 9 }, (_, i) => i / 8);
  const pieces = new Array(8);
  for (let i = 0; i < 8; i++) {
    const sa = bounds[i];
    const sb = bounds[i + 1];
    const ea = i === 0 ? 0 : Math.max(0, sa - P.ov);
    const eb = i === 7 ? 1 : Math.min(1, sb + P.ov);
    const a = idx(ea);
    const b = idx(eb);
    const local = (j) => {
      const s = S[j];
      let f = 1;
      if (i > 0 && s < sa) f = Math.min(f, (s - ea) / (sa - ea));
      if (i < 7 && s > sb) f = Math.min(f, (eb - s) / (eb - sb));
      return global(j) * clamp01(f) ** 0.5;
    };
    pieces[SPATIAL[i]] = { outline: strokeRange(c, local, a, b), origin: c[(a + b) >> 1], meta: { i } };
  }
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ x0: 230, x1: 1110, A0: 120, glide: 1.3, halves: 5.5 }) },
    { label: "KICK", pieces: build({ x0: 120, x1: 1220, A0: 268, glide: 1.6, W: 100, tau: 1.0, halves: 5 }) },
    { label: "glide", pieces: build({ x0: 30, x1: 1310, A0: 170, glide: 3.6, W: 72, tau: 0.45, halves: 3.6 }) },
  ],
  transit: tumble({ lift: 40, pinch: 0.15 }),
};
