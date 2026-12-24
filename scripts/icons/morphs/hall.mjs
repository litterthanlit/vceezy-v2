import { line, sampleEdges } from "../morph-kit.mjs";

/**
 * Hall: reverb as the room that makes it. Four walls' worth of reflections,
 * each further off, so smaller and fainter, round a far point off to one side.
 * Each pair of crescents is one frame, split at the far point.
 */
/** Where the sound goes. */
const VX = 846;
const VY = 246;
const ROOM = [47, 24, 1287, 562];
/** Each frame's size against the first: equal steps back, seen in perspective. */
const STEP = 0.64;
/** How much of each step back is wall: the near sides stand thick, the sides by the far point thin. */
const WALL = 0.2;
/** The halves overlap by this much either side of the far point, so no seam shows. */
const SEAM = 0.5;

export default function hall() {
  return [0, 1, 2, 3].flatMap((ring) =>
    [0, 2].map((side) => {
      const corners = (k) => {
        const x = VX + (ROOM[side] - VX) * k;
        const top = VY + (ROOM[1] - VY) * k;
        const bottom = VY + (ROOM[3] - VY) * k;
        const seam = VX + (side ? -SEAM : SEAM);
        return [[seam, top], [x, top], [x, bottom], [seam, bottom]];
      };
      const outer = STEP ** ring;
      const v = [...corners(outer), ...corners(outer * (1 - WALL)).reverse()];
      return {
        outline: sampleEdges(v.map((p, i) => line(p, v[(i + 1) % v.length]))),
        origin: [VX, VY],
        sampled: true,
        meta: { ring, wall: WALL, top: VY + (ROOM[1] - VY) * outer, bottom: VY + (ROOM[3] - VY) * outer, x: VX + (ROOM[side] - VX) * outer },
      };
    }),
  );
}
