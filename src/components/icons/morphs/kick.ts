import { need } from "./dots";
import { CENTER } from "./fx";
import { defineSound, mix, since } from "./sound";

/**
 * Kick: an 808 on a time axis. On each hit the whole wave is packed against
 * the left edge; as the pitch falls it unrolls to the right, each half cycle
 * swelling as the hit reaches it and dying after it. The highest go first, the
 * long low ones hang on. Then nothing: one hairline.
 */
const CY = CENTER[1];
const PHRASE = 3.2;
/** [time, strength]: BOOM . boom . . . . */
const HITS = [
  [0, 1],
  [1.2, 0.62],
] as const;
/** The hit reaches each next half cycle this much later. */
const TRAVEL = 0.028;
const RISE = 0.022;
/** How long the first half cycle rings, and how much longer each next one does (s). */
const FALL = 0.26;
const RING = 0.06;
/** How tightly the wave is packed at the hit (exponent on time; 1 = at rest), and how fast it unrolls (s). */
const PACK = 1.6;
const UNROLL = 0.13;

/** Up in RISE, then a bell-shaped fall: it stands long enough to be read, then drops to true silence. */
const boom = (a: number, fall: number) => (a <= 0 ? 0 : a < RISE ? Math.sin((Math.PI / 2) * (a / RISE)) : Math.exp(-(((a - RISE) / fall) ** 2)));

export const kick = defineSound({
  phrase: PHRASE,
  start: 0.2,
  quiet: [2.6, 3.1],
  read: ({ meta }) => ({ n: need(meta, "n", "kick"), x0: need(meta, "x0", "kick"), x1: need(meta, "x1", "kick"), spine: need(meta, "spine", "kick") }),
  init: () => ({ level: 1, pack: 1 }),
  piece(v, d, c, m) {
    let level = 0;
    let pack = 0;
    for (const [at, amp] of HITS) {
      const a = since(c, at, PHRASE);
      level = Math.max(level, amp * boom(a - d.n * TRAVEL, FALL + d.n * RING));
      pack = Math.max(pack, PACK * Math.exp(-a / UNROLL));
    }
    v.level = mix(1, level, m);
    v.pack = 1 + pack * m;
  },
  point(v, d, x, y, _k, out) {
    const w = d.x1 - d.x0;
    const off = y - CY;
    const h = Math.abs(off);
    out[0] = d.x0 + w * Math.max(0, (x - d.x0) / w) ** v.pack;
    out[1] = CY + Math.sign(off) * (Math.min(h, d.spine) + Math.max(0, h - d.spine) * v.level);
  },
});
