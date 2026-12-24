import { need } from "./dots";
import { defineSound, mix, since, strike } from "./sound";

/**
 * Hall: one hit let go in a big room. The walls light up one after another on
 * the way to the back, the back wall returns it, and each pass is weaker,
 * until the room is only thin lines again. A softer hit answers.
 */
const PHRASE = 3.8;
const HITS = [
  [0, 1],
  [1.9, 0.6],
] as const;
/** Time between neighbouring walls (s). */
const STEP = 0.085;
/** What the room keeps each time the sound crosses it. */
const KEEP = 0.5;
const PASSES = 4;
const RISE = 0.035;
const FALL = 0.13;
/** Wall depth in silence, and at full level: just short of the next frame. */
const THIN = 0.045;
const FULL = 0.31;
/** How far a wall gives as the sound hits it. */
const GIVE = 0.04;

export const hall = defineSound({
  phrase: PHRASE,
  start: 0.1,
  quiet: [1.5, 1.85],
  read({ meta, pts, origin }) {
    const n = (key: string) => need(meta, key, "hall");
    const top = n("top");
    const bottom = n("bottom");
    const x = n("x");
    const inner = new Uint8Array(pts.length / 2);
    for (let k = 0; k < inner.length; k++) {
      // Size of this point's rectangle against the frame's outer one.
      const y = pts[2 * k + 1] - origin[1];
      const s = Math.max((pts[2 * k] - origin[0]) / (x - origin[0]), y / ((y < 0 ? top : bottom) - origin[1]));
      inner[k] = s < 1 - n("wall") / 2 ? 1 : 0;
    }
    return { ring: n("ring"), wall: n("wall"), ox: origin[0], oy: origin[1], inner };
  },
  init: () => ({ outer: 1, inner: 1 }),
  piece(v, d, c, m) {
    let level = 0;
    for (const [at, amp] of HITS) {
      const a = since(c, at, PHRASE);
      for (let pass = 0; pass < PASSES; pass++) {
        // Out on even passes, back on odd ones.
        const walls = pass * 3 + (pass % 2 ? 3 - d.ring : d.ring);
        level = Math.max(level, amp * KEEP ** pass * strike(a - walls * STEP, RISE, FALL));
      }
    }
    v.outer = 1 - GIVE * level * m;
    v.inner = (v.outer * (1 - mix(d.wall, THIN + (FULL - THIN) * level, m))) / (1 - d.wall);
  },
  point(v, d, x, y, k, out) {
    const s = d.inner[k] ? v.inner : v.outer;
    out[0] = d.ox + (x - d.ox) * s;
    out[1] = d.oy + (y - d.oy) * s;
  },
});
