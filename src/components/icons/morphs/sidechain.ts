import { need } from "./dots";
import { defineSound, mix, since } from "./sound";

/**
 * Sidechain: four to the floor under a held chord. Each kick drives the round
 * mass into the strata. They give together, since no layer can pass through the
 * next, while the pressure runs out along them and thins the chord as it goes; then it swells back and lifts the
 * mass again. The last beat of the phrase never lands, and the layers lie flat.
 */
const BEAT = 0.49; // ~122 bpm
const BEATS = 8;
const PHRASE = BEAT * BEATS;
const ATTACK = 0.045;
/** Release: a damped swing, so the layers rebound a touch past flat. */
const DAMP = 7;
const SWING = 8;
/** How long the pressure takes to run along a layer, once clear of the mass (s per unit). */
const SPREAD = 0.00016;
/** How much fuller the chord sounds once the pressure is off. */
const SWELL = 0.3;

function push(a: number) {
  if (a <= 0) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  return Math.exp(-DAMP * (a - ATTACK)) * Math.cos(SWING * (a - ATTACK));
}

/** Pressure at phrase time c, felt `lag` s late. */
function press(c: number, lag: number) {
  const t = c - lag;
  const beat = Math.floor(t / BEAT);
  let v = 0;
  // The hit still ringing from the beat before carries over, so a new one never cuts it off.
  for (let b = beat - 1; b <= beat; b++) if (((b % BEATS) + BEATS) % BEATS !== BEATS - 1) v += push(since(t, b * BEAT, PHRASE));
  return v;
}

export const sidechain = defineSound({
  phrase: PHRASE,
  start: ATTACK,
  quiet: [PHRASE - 0.45, PHRASE - 0.1],
  read({ meta, pts }) {
    const n = (key: string) => need(meta, key, "sidechain");
    const d = { j: n("j"), bx: n("bx"), top: n("top"), gap: n("gap"), press: n("press"), wide: n("wide"), ink: n("ink"), r: n("r"), side: new Int8Array(pts.length / 2) };
    // Which face of its layer each point is on.
    for (let k = 0; k < d.side.length; k++) {
      const dent = Math.exp(-(((pts[2 * k] - d.bx) / d.wide) ** 2));
      d.side[k] = pts[2 * k + 1] < d.top + d.j * d.gap + d.press * (1 - d.j / 7) * dent ? -1 : 1;
    }
    return d;
  },
  init: () => ({ c: 0, m: 0, ball: 0 }),
  piece(v, d, c, m) {
    v.c = c;
    v.m = m;
    if (d.j < 0) {
      const q = mix(1, press(c, 0), m);
      // Rides on the top layer's upper face, wherever that is.
      const half = (p: number) => ((d.gap - (d.press / 7) * p) * d.ink * (1 + SWELL * (1 - p))) / 2;
      v.ball = d.press * (q - 1) - (half(q) - half(1));
    }
  },
  point(v, d, x, y, k, out) {
    out[0] = x;
    if (d.j < 0) {
      out[1] = y + v.ball;
      return;
    }
    const far = x - d.bx;
    const q = v.m ? mix(1, press(v.c, Math.max(0, Math.abs(far) - d.r) * SPREAD), v.m) : 1;
    const dent = q * Math.exp(-((far / d.wide) ** 2));
    const half = ((d.gap - (d.press / 7) * dent) * d.ink * (1 + SWELL * (1 - q))) / 2;
    out[1] = d.top + d.j * d.gap + d.press * (1 - d.j / 7) * dent + d.side[k] * half;
  },
});
