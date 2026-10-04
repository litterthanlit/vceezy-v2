/**
 * h5 core: the 3/4 woofer (from the perspective finalist) + a parametric 808
 * sub wave built from logo-style tapered half-cycles.
 */
import { brush, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { build as buildWoofer, LOOK as PLOOK, makeView } from "./src/perspective.mjs";

export { CX, CY, brush, makeView, buildWoofer, PLOOK };
export const RAD = Math.PI / 180;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
export const frac = (x) => x - Math.floor(x);

/** Swell with pointed tips; peak at s = peak. */
export const swellAt = (max, peak = 0.5, power = 0.6) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return max * Math.sin(Math.PI * clamp01(u)) ** power;
};

/**
 * One half-cycle of the wave as a brush crescent: from x0 to x1 on axis ay,
 * height A (positive = up), skew moves the crest toward x1 (+) or x0 (-),
 * width w at the crest, pointed tips at the zero crossings.
 */
export function halfCycle({ x0, x1, ay, A, w, skew = 0, power = 0.7, peakW = 0.5, steps = 160, tilt = 0 }) {
  const c = [];
  for (let j = 0; j <= steps; j++) {
    const u = j / steps;
    // skewed sine: warp u so the crest sits at 0.5 + skew/2
    const pk = 0.5 + skew / 2;
    const v = u < pk ? (0.5 * u) / pk : 0.5 + (0.5 * (u - pk)) / (1 - pk);
    const x = x0 + (x1 - x0) * u;
    c.push([x, ay - A * Math.sin(Math.PI * v) + tilt * (x - x0)]);
  }
  return brush(c, swellAt(w, peakW, power));
}

/**
 * The wave: n half-cycles starting at xs on axis ay. Half-lengths grow by
 * `grow` each cycle (808 glide: pitch drops, wavelength stretches),
 * amplitudes follow `amps`, widths `ws`. `gap` = hairline between tips.
 * `sign` = polarity of the first half-cycle (+1 crest first).
 */
export function wave({ xs, ay, h0, grow, amps, ws, gap = 12, sign = 1, skew = 0, power = 0.7, n = amps.length }) {
  const out = [];
  let x = xs;
  for (let j = 0; j < n; j++) {
    const h = h0 * grow ** j;
    const s = j % 2 === 0 ? sign : -sign;
    out.push(halfCycle({ x0: x + gap / 2, x1: x + h - gap / 2, ay, A: s * amps[j], w: ws[j], skew, power }));
    x += h;
  }
  return { parts: out, end: x };
}

export function bounds(polys) {
  const pts = polys.flat();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

// ---- continuous ribbon wave ---------------------------------------------------
const G = (u, m) => -2 * u ** 3 + 3 * u ** 2 + m * (u ** 3 - 2 * u ** 2 + u);

/** Arc-length trim of an open polyline: drop `a` units from the start and `b` from the end. */
export function trim(poly, a, b) {
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const L = cum[cum.length - 1];
  const at = (s) => {
    let j = 1;
    while (j < cum.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    return [poly[j - 1][0] + (poly[j][0] - poly[j - 1][0]) * t, poly[j - 1][1] + (poly[j][1] - poly[j - 1][1]) * t];
  };
  const out = [at(a)];
  for (let i = 0; i < poly.length; i++) if (cum[i] > a && cum[i] < L - b) out.push(poly[i]);
  out.push(at(L - b));
  return out;
}

/**
 * A sine-like ribbon of n half-cycles that reads as ONE stroke: half-cycles
 * share their tangent at every zero crossing (Hermite halves, crest slope 0),
 * and the brush width is continuous across the hairline cuts, so the pieces
 * look like one calligraphic wave sliced at its crossings.
 *   xs, ay      start point (on the axis)
 *   hs[j]       length of half-cycle j along x
 *   amps[j]     height of half-cycle j (sign alternates from `sign`)
 *   wc[j]       crest width of half-cycle j
 *   wj[j]       width at joint j (j = 0 is the start tip, n the end tip)
 *   pk[j]       crest position (fraction of the half) for each half
 *   mEnd        [start, end] Hermite slopes at the two outer tips
 *   gap         hairline cut at each joint (arc length)
 */
export function ribbon({ xs, ay, hs, amps, wc, wj, pk = hs.map(() => 0.5), sign = 1, gap = 12, mEnd = [1.2, 0.9], power = 0.7, steps = 180 }) {
  const n = hs.length;
  const X = [xs];
  for (let j = 0; j < n; j++) X.push(X[j] + hs[j]);
  // physical slope at each interior joint: geometric mean of the two halves' pure-sine slopes
  const sl = [];
  for (let j = 1; j < n; j++) {
    const a = (Math.PI * amps[j - 1]) / hs[j - 1];
    const b = (Math.PI * amps[j]) / hs[j];
    sl[j] = Math.sqrt(a * b);
  }
  const parts = [];
  for (let j = 0; j < n; j++) {
    const s = (j % 2 === 0 ? sign : -sign);
    const x0 = X[j];
    const x1 = X[j + 1];
    const xp = x0 + (x1 - x0) * pk[j];
    const A = amps[j];
    const dl = xp - x0;
    const dr = x1 - xp;
    const mL = j === 0 ? mEnd[0] : Math.min(2.9, (sl[j] * dl) / A);
    const mR = j === n - 1 ? mEnd[1] : Math.min(2.9, (sl[j + 1] * dr) / A);
    const c = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      if (t <= pk[j]) {
        const u = t / pk[j];
        c.push([x0 + dl * u, ay - s * A * G(u, mL)]);
      } else {
        const u = (1 - t) / (1 - pk[j]);
        c.push([x1 - dr * u, ay - s * A * G(u, mR)]);
      }
    }
    const cut = trim(c, j === 0 ? 0 : gap / 2, j === n - 1 ? 0 : gap / 2);
    // width: joint -> crest -> joint, crest at the arc-length fraction of the crest
    let cl = 0;
    const cum = [0];
    for (let k = 1; k < cut.length; k++) cum.push((cl += Math.hypot(cut[k][0] - cut[k - 1][0], cut[k][1] - cut[k - 1][1])));
    let kp = 0;
    for (let k = 0; k < cut.length; k++) if (Math.abs(cut[k][0] - xp) < Math.abs(cut[kp][0] - xp)) kp = k;
    const sp = cum[kp] / cl;
    const wl = wj[j];
    const wr = wj[j + 1];
    const width = (q) =>
      q < sp ? wl + (wc[j] - wl) * Math.sin((Math.PI / 2) * (q / sp)) ** power : wr + (wc[j] - wr) * Math.sin((Math.PI / 2) * ((1 - q) / (1 - sp))) ** power;
    parts.push(brush(cut, width));
  }
  return { parts, end: X[n], X };
}

// ---- chirped 808 wave ------------------------------------------------------------
/** Cosine interpolation through values at Φ = 0.5, 1.5, ... (constant outside). */
export const crestInterp = (vals, phi) => {
  const x = phi - 0.5;
  if (x <= 0) return vals[0];
  if (x >= vals.length - 1) return vals[vals.length - 1];
  const i = Math.floor(x);
  const t = (1 - Math.cos(Math.PI * (x - i))) / 2;
  return vals[i] + (vals[i + 1] - vals[i]) * t;
};

/**
 * One continuous chirped sine (an 808: the pitch glides down so every
 * half-cycle is `ratio` times longer than the last), cut at its zero
 * crossings into n pieces with hairline gaps. Shape is ONE function, so tangent
 * and width are continuous across every cut.
 *   xs, ay    source point (on the axis)
 *   h0        length of the first half-cycle; ratio = growth per half-cycle
 *   amps[j]   crest height of half j (smoothly interpolated between crests)
 *   wc[j]     crest width of half j; base = joint width / crest width
 *   fat       3rd-harmonic broadening of the crests (0 = pure sine, ~0.06 = saturated)
 *   lean      crest lean toward +x (0 = symmetric)
 *   tipIn/tipOut  length (in half-cycles) of the pointed taper at the source / the end
 */
export function chirp({ xs, ay, n = 3, h0, ratio = 1.25, amps, wc, base = 0.55, fat = 0.04, lean = 0, sign = 1, gap = 12, tipIn = 0.35, tipOut = 0.6, power = 0.8, steps = 220, phi = 0, attack = 0.35, overlap = 0.004, tipPow = 0.6, release = 1, relLen = 0.5, atkLen = 0.5 }) {
  const g = Math.log(ratio);
  // x at phase Φ (in half-cycles from the source)
  const xAt = (P) => (Math.abs(g) < 1e-6 ? xs + h0 * P : xs + (h0 * (Math.exp(g * P) - 1)) / g);
  const S = (v) => {
    // lean: smooth warp w = f + a sin^2(pi f) (slope 1 at both ends, so joints stay tangent-continuous);
    // a < 0 moves the crest toward +x
    const f = v - Math.floor(v);
    const a = -0.3 * Math.max(-1, Math.min(1, lean));
    const w = f + a * Math.sin(Math.PI * f) ** 2;
    const k = Math.floor(v);
    const sgn = k % 2 === 0 ? 1 : -1;
    return (sgn * (Math.sin(Math.PI * w) + fat * Math.sin(3 * Math.PI * w))) / (1 - fat);
  };
  const smooth = (t) => {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  };
  // amplitude pinned toward the axis at both ends, so the tapered tips lie flat at any phase
  const env = (P) => crestInterp(amps, P) * (attack + (1 - attack) * smooth(P / atkLen)) * (release + (1 - release) * smooth((n - P) / relLen));
  const width = (P) => {
    const s = S(P - phi);
    const taper = Math.min(smooth(P / tipIn), smooth((n - P) / tipOut)) ** tipPow;
    // smooth pressure (no cusp at the zero crossings): S^2 is flat-bottomed there
    return crestInterp(wc, P) * (base + (1 - base) * Math.min(1, s * s) ** power) * taper;
  };
  const parts = [];
  for (let j = 0; j < n; j++) {
    const c = [];
    const ws = [];
    const seam = gap <= 0;
    const p0 = j === 0 || !seam ? j : j - overlap;
    const p1 = j === n - 1 || !seam ? j + 1 : j + 1 + overlap;
    for (let k = 0; k <= steps; k++) {
      const P = p0 + ((p1 - p0) * k) / steps;
      c.push([xAt(P), ay - sign * env(P) * S(P - phi)]);
      ws.push(width(P));
    }
    // arc-length trim at the joints, width carried along
    const cum = [0];
    for (let k = 1; k < c.length; k++) cum.push(cum[k - 1] + Math.hypot(c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1]));
    const L = cum[cum.length - 1];
    const a = j === 0 || seam ? 0 : gap / 2;
    const b = j === n - 1 || seam ? 0 : gap / 2;
    const at = (s, arr) => {
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return arr === c ? [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t] : ws[i - 1] + (ws[i] - ws[i - 1]) * t;
    };
    const cc = [at(a, c)];
    const ww = [at(a, ws)];
    for (let k = 0; k < c.length; k++) if (cum[k] > a && cum[k] < L - b) (cc.push(c[k]), ww.push(ws[k]));
    cc.push(at(L - b, c));
    ww.push(at(L - b, ws));
    // never wider than the bend allows (half-width <= 0.75 x local radius), so the inner edge
    // can't fold at any state; done on an even resample, with a smooth lower envelope (erode then blur)
    {
      const cum2 = [0];
      for (let k = 1; k < cc.length; k++) cum2.push(cum2[k - 1] + Math.hypot(cc[k][0] - cc[k - 1][0], cc[k][1] - cc[k - 1][1]));
      const L2 = cum2[cum2.length - 1];
      const N2 = Math.max(24, Math.round(L2 / 3));
      const ec = [];
      const ew = [];
      let jj = 1;
      for (let k = 0; k <= N2; k++) {
        const t = (k / N2) * L2;
        while (jj < cum2.length - 1 && cum2[jj] < t) jj++;
        const u = (t - cum2[jj - 1]) / (cum2[jj] - cum2[jj - 1] || 1);
        ec.push([cc[jj - 1][0] + (cc[jj][0] - cc[jj - 1][0]) * u, cc[jj - 1][1] + (cc[jj][1] - cc[jj - 1][1]) * u]);
        ew.push(ww[jj - 1] + (ww[jj] - ww[jj - 1]) * u);
      }
      const H = 5;
      const lim = ec.map((b, k) => {
        const a = ec[Math.max(k - H, 0)];
        const e = ec[Math.min(k + H, ec.length - 1)];
        const cr = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
        const ab = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const be = Math.hypot(e[0] - b[0], e[1] - b[1]);
        const ae = Math.hypot(e[0] - a[0], e[1] - a[1]);
        const r = Math.abs(cr) < 1e-9 ? Infinity : (ab * be * ae) / (2 * Math.abs(cr));
        return Math.min(ew[k], 1.5 * r);
      });
      const R = 7;
      const ero = lim.map((_, k) => {
        let m = Infinity;
        for (let d = -R; d <= R; d++) m = Math.min(m, lim[Math.min(Math.max(k + d, 0), lim.length - 1)]);
        return m;
      });
      const blur = ero.map((_, k) => {
        let sum = 0;
        for (let d = -R; d <= R; d++) sum += ero[Math.min(Math.max(k + d, 0), ero.length - 1)];
        return sum / (2 * R + 1);
      });
      cc.length = 0;
      ww.length = 0;
      ec.forEach((q, k) => {
        cc.push(q);
        ww.push(Math.min(ew[k], blur[k]));
      });
    }
    // brush with per-vertex width
    const left = [];
    const right = [];
    cc.forEach((p, i) => {
      const p0 = cc[Math.max(i - 1, 0)];
      const p1 = cc[Math.min(i + 1, cc.length - 1)];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const nx = -(p1[1] - p0[1]) / len;
      const ny = (p1[0] - p0[0]) / len;
      const w = ww[i] / 2;
      left.push([p[0] + nx * w, p[1] + ny * w]);
      right.push([p[0] - nx * w, p[1] - ny * w]);
    });
    parts.push([...left, ...right.reverse()]);
  }
  return { parts, end: xAt(n), xAt };
}

/**
 * chirp2: the same 808 wave as chirp(), built as ONE stroke and then split.
 * The whole centreline is sampled, resampled evenly by arc length, its width
 * limited by the local bend (half-width <= kr x radius, via a smooth lower
 * envelope: erode then blur), and offset with normals of the full curve; only
 * then is it cut at the zero crossings Φ = 1..n-1. Seam vertices are shared,
 * so the joints are invisible at every state.
 */
export function chirp2({ xs, ay, n = 3, h0, ratio = 1.25, amps, wc, base = 0.55, fat = 0.04, lean = 0, sign = 1, tipIn = 0.35, tipOut = 0.6, tipPow = 1, power = 1, phi = 0, attack = 0.35, atkLen = 0.5, release = 1, relLen = 0.5, kr = 0.55, step = 2.5, ov = 2 }) {
  const g = Math.log(ratio);
  const xAt = (P) => (Math.abs(g) < 1e-6 ? xs + h0 * P : xs + (h0 * (Math.exp(g * P) - 1)) / g);
  const a = -0.3 * Math.max(-1, Math.min(1, lean));
  const S = (v) => {
    const f = v - Math.floor(v);
    const w = f + a * Math.sin(Math.PI * f) ** 2;
    const sgn = Math.floor(v) % 2 === 0 ? 1 : -1;
    return (sgn * (Math.sin(Math.PI * w) + fat * Math.sin(3 * Math.PI * w))) / (1 - fat);
  };
  const env = (P) => crestInterp(amps, P) * (attack + (1 - attack) * smooth(P / atkLen)) * (release + (1 - release) * smooth((n - P) / relLen));
  const width = (P) => {
    const s = S(P - phi);
    const taper = Math.min(smooth(P / tipIn), smooth((n - P) / tipOut)) ** tipPow;
    return crestInterp(wc, P) * (base + (1 - base) * Math.min(1, s * s) ** power) * taper;
  };
  // 1. dense samples in Φ
  const M = n * 600;
  const raw = [];
  for (let k = 0; k <= M; k++) {
    const P = (n * k) / M;
    raw.push({ P, x: xAt(P), y: ay - sign * env(P) * S(P - phi), w: width(P) });
  }
  // 2. even arc-length resample
  const cum = [0];
  for (let k = 1; k < raw.length; k++) cum.push(cum[k - 1] + Math.hypot(raw[k].x - raw[k - 1].x, raw[k].y - raw[k - 1].y));
  const L = cum[cum.length - 1];
  const N = Math.max(60, Math.round(L / step));
  const C = [];
  let j = 1;
  for (let k = 0; k <= N; k++) {
    const t = (k / N) * L;
    while (j < cum.length - 1 && cum[j] < t) j++;
    const u = (t - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    const A = raw[j - 1];
    const B = raw[j];
    C.push({ P: A.P + (B.P - A.P) * u, x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, w: A.w + (B.w - A.w) * u });
  }
  // 3. bend limit + smooth lower envelope
  const H = 6;
  const lim = C.map((b, k) => {
    const p = C[Math.max(k - H, 0)];
    const q = C[Math.min(k + H, C.length - 1)];
    const cr = Math.abs((b.x - p.x) * (q.y - p.y) - (b.y - p.y) * (q.x - p.x));
    const r = cr < 1e-9 ? Infinity : (Math.hypot(b.x - p.x, b.y - p.y) * Math.hypot(q.x - b.x, q.y - b.y) * Math.hypot(q.x - p.x, q.y - p.y)) / (2 * cr);
    return Math.min(b.w, 2 * kr * r);
  });
  const R = 8;
  const clampI = (k) => Math.min(Math.max(k, 0), C.length - 1);
  const ero = lim.map((_, k) => {
    let m = Infinity;
    for (let d = -R; d <= R; d++) m = Math.min(m, lim[clampI(k + d)]);
    return m;
  });
  const W = ero.map((_, k) => {
    let s = 0;
    for (let d = -R; d <= R; d++) s += ero[clampI(k + d)];
    return Math.min(C[k].w, s / (2 * R + 1));
  });
  // 4. offsets with normals of the full curve
  const Lft = [];
  const Rgt = [];
  C.forEach((c, k) => {
    const p = C[clampI(k - 1)];
    const q = C[clampI(k + 1)];
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / len;
    const ny = (q.x - p.x) / len;
    Lft.push([c.x + (nx * W[k]) / 2, c.y + (ny * W[k]) / 2]);
    Rgt.push([c.x - (nx * W[k]) / 2, c.y - (ny * W[k]) / 2]);
  });
  // 4b. round any corner the inner offset still turns: light box blur along each edge,
  // window shrinking to nothing at the tips so the points stay exact
  const soften = (E, Rb = 8, passes = 3) => {
    let cur = E;
    for (let pass = 0; pass < passes; pass++) {
      cur = cur.map((pt, k) => {
        const r = Math.min(Rb, k, cur.length - 1 - k);
        if (r <= 0) return pt;
        let x = 0;
        let y = 0;
        for (let d = -r; d <= r; d++) {
          x += cur[k + d][0];
          y += cur[k + d][1];
        }
        return [x / (2 * r + 1), y / (2 * r + 1)];
      });
    }
    return cur;
  };
  const LftS = soften(Lft);
  const RgtS = soften(Rgt);
  Lft.splice(0, Lft.length, ...LftS);
  Rgt.splice(0, Rgt.length, ...RgtS);
  // 5. split at Φ = 1..n-1 (a couple of shared samples of overlap so no seam can open)
  const cuts = [0];
  for (let m = 1; m < n; m++) cuts.push(C.findIndex((c) => c.P >= m));
  cuts.push(C.length - 1);
  const parts = [];
  for (let m = 0; m < n; m++) {
    const i0 = m === 0 ? 0 : cuts[m] - ov;
    const i1 = m === n - 1 ? C.length - 1 : cuts[m + 1] + ov;
    parts.push([...Lft.slice(i0, i1 + 1), ...Rgt.slice(i0, i1 + 1).reverse()]);
  }
  return { parts, end: xAt(n), xAt };
}
