import { CX, CY, brush, swell, arc, roundedPath, mirrorX } from "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";

/** Cassette: body, a tape window, and two reels that spin at runtime. */
export default function cassette() {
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
  pieces[2] = { outline: rl.l, origin: reelL, meta: { spin: true } }; // L1
  pieces[4] = { outline: rl.r, origin: reelL, meta: { spin: true } }; // L2
  pieces[5] = { outline: rr.l, origin: reelR_, meta: { spin: true } }; // R2
  pieces[3] = { outline: rr.r, origin: reelR_, meta: { spin: true } }; // R1
  pieces[6] = { outline: windowLeft, origin: [CX, CY] }; // L3
  pieces[7] = { outline: mirrorX(windowLeft, CX), origin: [CX, CY] }; // R3
  return pieces;
}
