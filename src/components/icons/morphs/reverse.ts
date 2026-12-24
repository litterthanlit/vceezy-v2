import { need } from "./dots";
import { CENTER } from "./fx";
import { defineSound, mix } from "./sound";

/**
 * Reverse: a cymbal played backwards. The strands lie in one hairline, part,
 * and open faster and faster, shivering as they get loud. At the top the sound
 * is cut: everything falls shut inside two frames, and the page stays empty
 * long enough to notice.
 */
const CY = CENTER[1];
const PHRASE = 3;
/** The cut, and how long it takes (s). */
const CUT = 2.15;
const SHUT = 0.035;
/** Steepness of the swell in time. */
const RISE = 2.1;
/** Shiver of the strands' width at full level, and its rate (rad/s). */
const SHIVER = 0.22;
const RATE = 31;

function swell(c: number) {
  if (c >= CUT) return Math.max(0, 1 - (c - CUT) / SHUT);
  return (Math.exp((RISE * c) / CUT) - 1) / (Math.exp(RISE) - 1);
}

export const reverse = defineSound({
  phrase: PHRASE,
  start: CUT - 0.22,
  quiet: [CUT + 0.25, PHRASE - 0.1],
  read({ meta, pts }) {
    const n = (key: string) => need(meta, key, "reverse");
    const [off, half, x0, x1, rise, spine] = [n("off"), n("half"), n("x0"), n("x1"), n("rise"), n("spine")];
    const env = new Float64Array(pts.length / 2);
    const side = new Int8Array(env.length);
    for (let k = 0; k < env.length; k++) {
      env[k] = Math.max(0, (Math.exp((rise * (pts[2 * k] - x0)) / (x1 - x0)) - 1) / (Math.exp(rise) - 1));
      side[k] = pts[2 * k + 1] < CY + off * env[k] ? -1 : 1;
    }
    return { off, half, spine, env, side };
  },
  init: () => ({ level: 1, half: 1 }),
  piece(v, d, c, m) {
    const g = swell(c);
    v.level = mix(1, g, m);
    v.half = d.half * (1 + SHIVER * g * m * Math.sin(RATE * c + d.off));
  },
  point(v, d, x, _y, k, out) {
    out[0] = x;
    out[1] = CY + (d.off + d.side[k] * v.half) * d.env[k] * v.level + d.side[k] * d.spine;
  },
});
