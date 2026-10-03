import { animate, type AnimationPlaybackControls } from "framer-motion";
import { defineMorph } from "./types";

const SPIN_DEG_PER_S = 150;
const COAST = { type: "spring", stiffness: 60, damping: 18 } as const;

interface State {
  spin: number;
  spinning: boolean;
  coast: AnimationPlaybackControls | null;
  cos: number;
  sin: number;
}

/** Ease the reels round to the next whole turn so they line back up with the logo arcs. */
function coast(s: State) {
  s.spinning = false;
  const rest = Math.ceil(s.spin / 360) * 360;
  s.coast?.stop();
  return new Promise<void>((resolve) => {
    if (s.spin === rest) return resolve();
    s.coast = animate(s.spin, rest, {
      ...COAST,
      onUpdate: (v) => (s.spin = v),
      onComplete: resolve,
      onStop: resolve,
    });
  });
}

/** Cassette: reel pieces (meta.spin) rotate around their hub. */
export const cassette = defineMorph<State>({
  init: () => ({ spin: 0, spinning: true, coast: null, cos: 1, sin: 0 }),
  frame(s, _t, dt) {
    if (s.spinning) s.spin += dt * SPIN_DEG_PER_S;
  },
  piece(s, f) {
    const a = f.piece.meta?.spin ? (s.spin * Math.PI) / 180 : 0;
    s.cos = Math.cos(a);
    s.sin = Math.sin(a);
  },
  point(s, f, x, y, _k, out) {
    const [ox, oy] = f.piece.origin;
    const dx = x - ox;
    const dy = y - oy;
    out[0] = ox + dx * s.cos - dy * s.sin;
    out[1] = oy + dx * s.sin + dy * s.cos;
  },
  // Natural end: let the tape coast to a stop before folding back.
  beforeLeave: (s) => coast(s),
  // Interrupted: coast while the shapes fold back.
  onLeave(s) {
    if (s.spinning) void coast(s);
  },
  busy: (s) => s.spinning || s.coast?.state === "running",
});
