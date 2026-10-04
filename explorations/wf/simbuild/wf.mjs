// src/components/icons/morphs/types.ts
var defineMorph = (b) => b;

// src/components/icons/morphs/waveform.ts
var BEAT = 0.5;
var STEP = BEAT / 4;
var DROP = 0.42;
var PHRASE = 24;
var LOOKBACK = 10;
var DOT = 0.07;
var RIPPLE = 0.03;
var RING = [3, 3, 2, 2, 1, 1, 0, 0];
var SLOT = [0, 7, 1, 6, 2, 5, 3, 4];
var KICK = [1.05, 0.85, 0.55, 0.22];
var CRASH = [1.05, 1, 0.94, 0.88];
var SNARE = [0.3, 0.55, 0.85, 1];
var PAD = [0.08, 0.12, 0.16, 0.2];
var HIT = [0.25, 0.32, 0.4, 0.46];
var K = 1100;
var C = 30;
var hash = (a, b) => {
  let h = Math.imul(a + 40503, 2246822507) ^ Math.imul(b + 32586, 3266489909);
  h = Math.imul(h ^ h >>> 15, 668265263);
  return ((h ^ h >>> 13) >>> 0) / 4294967296;
};
var smooth = (p, a, b) => {
  const u = p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a);
  return u * u * (3 - 2 * u);
};
function level(s, i, t) {
  if (t < DROP) return DOT * (DROP - t < 0.07 ? 0.6 : 1);
  const ring = RING[i];
  const slot = SLOT[i];
  const n = Math.min(Math.floor((t - DROP) / STEP), s.stop);
  let kick = 0;
  let duck = 0;
  let perc = 0;
  for (let j = Math.max(0, n - LOOKBACK); j <= n; j++) {
    const age = t - (DROP + j * STEP);
    const b = j % PHRASE;
    const r = hash(j, slot);
    if (b === 0) {
      const a = age - ring * RIPPLE;
      if (a >= 0) perc += CRASH[ring] * (0.9 + 0.15 * r) * Math.exp(-a / (j === s.stop ? 0.2 : 0.22));
      continue;
    }
    if ((b & 3) === 0) {
      const a = age - ring * RIPPLE;
      if (a >= 0) {
        const e = Math.exp(-a / 0.14);
        kick += KICK[ring] * (0.85 + 0.25 * r) * e;
        duck += Math.exp(-a / 0.25);
      }
    }
    if (b >= PHRASE - 4) {
      const at = (b - (PHRASE - 4)) * 2;
      if (slot === at || slot === at + 1) perc += 0.95 * Math.exp(-age / 0.1);
      continue;
    }
    if (b % 8 === 4) {
      const a = age - (3 - ring) * 0.02;
      if (a >= 0) perc += SNARE[ring] * (0.6 + 0.4 * r) * Math.exp(-a / 0.12);
    }
    if (r < HIT[ring]) perc += (0.3 + 0.65 * hash(slot, j)) * Math.exp(-age / 0.1);
  }
  const wob = 0.5 + 0.5 * Math.sin(t * 9.1 + slot * 1.7) * Math.sin(t * 5.3 + slot * 2.9);
  const d = slot - (3.5 + 4 * Math.sin(t * Math.PI));
  const pad = (PAD[ring] * (0.3 + 1.1 * wob) + 0.18 * Math.exp(-d * d * 0.4)) * (1 - 0.95 * Math.min(duck, 1));
  const bed = t < s.quietAt ? 1 : Math.exp(-(t - s.quietAt) / 0.1);
  s.kick[i] = kick;
  return DOT * (1 - 0.4 * bed) + bed * pad + kick + perc;
}
var waveform = defineMorph({
  spring: { stiffness: 320, damping: 30 },
  stagger: 0.07,
  holdMs: 1600,
  init: () => ({
    t: 0,
    h: new Float64Array(8).fill(DOT),
    v: new Float64Array(8),
    kick: new Float64Array(8),
    stop: Infinity,
    quietAt: Infinity,
    release: null,
    releaseAt: 0,
    sx: 1,
    sy: 1,
    dx: 0,
    sq: 0,
    mx: 0,
    my: 0
  }),
  frame(s, t, dt) {
    s.t = t;
    const sub = 4;
    const hs = dt / sub;
    for (let i = 0; i < 8; i++) {
      const e = level(s, i, t);
      const target = e < 0.85 ? e : 0.85 + 0.15 * Math.tanh((e - 0.85) / 0.15);
      for (let k = 0; k < sub; k++) {
        s.v[i] += (K * (target - s.h[i]) - C * s.v[i]) * hs;
        s.h[i] += s.v[i] * hs;
      }
    }
    if (s.release && t >= s.releaseAt) {
      s.release();
      s.release = null;
    }
  },
  piece(s, f) {
    const h = Math.min(Math.max(s.h[f.i], 0.04), 1.3);
    s.sy = h;
    const w = h < 1 ? 1 + 0.6 * (1 - h) ** 3 : 1 - 0.4 * (h - 1);
    s.sx = w / (1 + 0.01 * Math.abs(s.v[f.i]));
    s.dx = (f.piece.origin[0] - 667) * 0.035 * Math.min(s.kick[f.i], 1);
    s.sq = smooth(f.amt, 0, 0.5);
    s.mx = smooth(f.amt, 0.15, 0.85);
    s.my = smooth(f.amt, 0.5, 1);
  },
  point(s, f, x, y, _k, out) {
    const [ox, oy] = f.piece.origin;
    out[0] = ox + s.dx + (x - ox) * s.sx;
    out[1] = oy + (y - oy) * s.sy;
  },
  blend(s, f, lx, ly, tx, ty, _k, out) {
    const cy = f.piece.origin[1];
    const fy = cy + (ly - cy) * (1 - 0.94 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
  },
  // Natural end: play to the end of the phrase, land a crash, let it ring out, then fold.
  beforeLeave(s) {
    const now = Math.floor((s.t - DROP) / STEP);
    const end = Math.max(PHRASE, Math.ceil((now + 1) / PHRASE) * PHRASE);
    s.stop = end;
    s.quietAt = DROP + end * STEP;
    s.releaseAt = s.quietAt + 0.3;
    return new Promise((resolve) => s.release = resolve);
  },
  // Interrupted (or after the crash): cut the music where it is.
  onLeave(s) {
    s.stop = Math.min(s.stop, Math.floor((s.t - DROP) / STEP));
    s.quietAt = Math.min(s.quietAt, s.t);
    s.release?.();
    s.release = null;
  }
});
export {
  waveform
};
