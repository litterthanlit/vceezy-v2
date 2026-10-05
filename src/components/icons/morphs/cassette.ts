import { animate, type AnimationPlaybackControls } from "framer-motion";
import type { MorphPiece } from "../logo-morph-data";
import { defineMorph } from "./types";

/**
 * Cassette: the logo's outer arcs close into a tape shell and its head bridge
 * (clean line-icon strokes, see scripts/icons/morphs/cassette.mjs), the inner
 * arcs gather inside, the case shuts, and they wind round into two reels that
 * play: a calm, steady roll that leans gently into the beat. A natural end
 * slows the tape to a stop on a whole turn, so every reel is back where it
 * wound up; they unwind into the logo's arcs inside the shell, and the case
 * opens home.
 *
 * Each reel turns rigidly on its hub — tape and hub together, like a real
 * reel — and one tape position `x` (degrees) drives both reels.
 *
 * Travel: every piece starts as its crescent (`meta.from`, the crescent's
 * outline in the stroke's own point layout), thins into its PROTO — the
 * stroke laid along the crescent's midline (`meta.proto`) — and that stroke
 * bends into place, so each in-between is a clean stroke. The two match the
 * live shape point for point; the engine draws the exact logo at rest.
 */

/**
 * Where each reel layer (0 = tape, L2/R2; 1 = hub, L3/R3) rests while
 * unwound, as a fraction of the way from its logo arc to its reel: the logo's
 * arcs nested inside the shell.
 */
const BLOOM = [0.6, 0.45];
/** While unwound, the arcs also tuck this much toward the middle to clear the shell. */
const TUCK = 0.12;
/** Tape speed while playing, degrees per second: about half a turn a second. */
const PLAY = 200;
/** Wow: a slow, slight drift in the tape speed. */
const WOW = { amp: 0.05, hz: 0.4 };
/**
 * Beat (80 bpm): the reels surge and the case swells a touch on every kick,
 * along a smooth pulse that peaks `attack` seconds after the kick and dies
 * away, so nothing ever jumps.
 */
const BEAT = { period: 0.75, attack: 0.08, surge: 0.2, thump: 0.01 };
/** Share of the way a crescent has thinned into its proto stroke by the time it is this far along. */
const THIN = 0.3;
/** Coming in, the bridge drops toward the bottom edge ahead of sliding into place (0 = a straight path). */
const DROP = 0.8;
/** Tape stop: a planned slow-down that lands every reel on a whole turn. */
const STOP_S = 0.85;
/** How far into a natural stop the reels start unwinding into arcs. */
const UNWIND_AT = 0.68;
/**
 * Winding into reels / unwinding back into arcs. The wind overshoots a touch,
 * so each ring's ends meet and overlap at once instead of creeping shut.
 */
const WIND = { type: "spring", stiffness: 240, damping: 19 } as const;
const UNWIND = { type: "spring", stiffness: 260, damping: 26 } as const;
/** Shell progress at which the case counts as shut and play starts. */
const SHUT = 0.9;

type Phase = "load" | "play" | "stop" | "stopped";

/** Where a piece's points start (its crescent) and the stroke they thin into, matching `pts` by index. */
interface Travel {
  from: Float64Array;
  proto: Float64Array;
}

interface Stop {
  x0: number;
  v0: number;
  land: number;
  dur: number;
  t: number;
}

interface State {
  phase: Phase;
  /** Tape position (degrees) and its current speed. */
  x: number;
  v: number;
  stop: Stop | null;
  /** Resolves a natural (awaited) stop. */
  stopped: (() => void) | null;
  /** 0 = arcs unwound inside the shell, 1 = wound into reels. */
  curl: number;
  curlAnim: AnimationPlaybackControls | null;
  /** The unwind started near the end of a natural stop. */
  unwinding: Promise<void> | null;
  leaving: boolean;
  /** Shell progress this frame (pieces 0/1 render first). */
  shell: number;
  /** Beat pulse 0..1. */
  beat: number;
  /**
   * Per piece: whole-turn anchor for its rotation, and how much of the spin
   * it showed last frame. Rotation is (x − base) × that share, so a piece
   * can be re-anchored invisibly whenever its share is exactly 1.
   */
  base: number[];
  share: number[];
  /** Logo centre (the shell's origin). */
  cx: number;
  // per-piece scratch for blend()
  path: Travel;
  /** Shell/bridge travel (0 = logo, 1 = live shape) and the bridge's drop; how far the crescent has thinned into its proto. */
  e: number;
  drop: number;
  thin: number;
  /** Reel travel, held inside the shell while it is shut. */
  eff: number;
  tuck: number;
  cos: number;
  sin: number;
  hx: number;
  hy: number;
  reel: boolean;
  thump: number;
}

const TAU = Math.PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/**
 * Development guard: the build orders each piece's points so `from` point k
 * lines up with the logo's point k, running the same way round, at the
 * cyclic shift of least travel. The builder aligns by `from` (`alignBy`), so
 * on that input it keeps the order and `meta.from` / `meta.proto` match `pts`
 * by index. If `from` runs the other way round or another shift fits better,
 * the builder will have reordered the points.
 */
function checkOrder(p: Float64Array, logo: readonly number[]) {
  const n = p.length >> 1;
  const area = (a: ArrayLike<number>) => {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      sum += a[2 * k] * a[2 * j + 1] - a[2 * j] * a[2 * k + 1];
    }
    return sum;
  };
  const fail = () =>
    console.error("cassette: a piece's points no longer line up with its meta.from / meta.proto — check fromLogo in scripts/icons/morphs/strokes.mjs against the builder's alignment");
  if (Math.sign(area(p)) !== Math.sign(area(logo))) return fail();
  const cost = (shift: number) => {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const j = (k + shift) % n;
      sum += (p[2 * j] - logo[2 * k]) ** 2 + (p[2 * j + 1] - logo[2 * k + 1]) ** 2;
    }
    return sum;
  };
  const own = cost(0);
  for (let shift = 1; shift < n; shift++) if (cost(shift) < own) return fail();
}

const travels = new WeakMap<MorphPiece, Travel>();
/** The piece's travel (see scripts/icons/morphs/strokes.mjs), checked once in development. */
function travelOf(piece: MorphPiece, logo: readonly number[]) {
  let tr = travels.get(piece);
  if (tr) return tr;
  const list = (key: string) => {
    const v = piece.meta?.[key];
    if (typeof v !== "object" || v.length !== piece.pts.length) throw new Error(`cassette: piece meta is missing "${key}" — run npm run icons`);
    return Float64Array.from(v);
  };
  tr = { from: list("from"), proto: list("proto") };
  travels.set(piece, tr);
  if (process.env.NODE_ENV !== "production") checkOrder(tr.from, logo);
  return tr;
}
/** Reel layer of a piece index (pieces 4..7), or -1 for the shell (0, 1) and the head bridge (2, 3). */
const layerOf = (i: number) => (i < 4 ? -1 : (i >> 1) - 2);

/** Beat pulse at t seconds: rises from 0, peaks at 1 `attack` seconds after each kick, then dies away. */
function pulse(t: number) {
  const a = (t % BEAT.period) / BEAT.attack;
  return a * Math.exp(1 - a);
}

/**
 * Plan a stop from (x0, v0) that lands on a whole turn: cubic Hermite with
 * zero end speed. Distances within [v·T/3, 2v·T/3] keep the speed falling the
 * whole way (no surge, no reverse), so pick the landing and duration nearest
 * the nominal stop.
 */
function planStop(x0: number, v0: number, nominal: number): Stop {
  const v = Math.max(v0, PLAY / 2);
  let best = { land: x0, dur: nominal, cost: Infinity };
  const first = Math.floor(x0 / 360) + 1;
  for (let k = 0; k < 6; k++) {
    const land = (first + k) * 360;
    const d = land - x0;
    const dur = Math.min(Math.max(nominal, (1.5 * d) / v), (3 * d) / v);
    const cost = Math.abs(dur - nominal);
    if (cost < best.cost) best = { land, dur, cost };
  }
  return { x0, v0: v, land: best.land, dur: best.dur, t: 0 };
}

/** Spring the curl to `to`; resolves once within `near` of it (the tail keeps going). */
function curlTo(s: State, to: number, spring: typeof WIND | typeof UNWIND, near = 0) {
  s.curlAnim?.stop();
  return new Promise<void>((resolve) => {
    if (s.curl === to) return resolve();
    s.curlAnim = animate(s.curl, to, {
      ...spring,
      onUpdate: (v) => {
        s.curl = v;
        if (Math.abs(v - to) <= near) resolve();
      },
      onComplete: () => {
        s.curl = to;
        resolve();
      },
      onStop: resolve,
    });
  });
}

/** Stop the tape onto a whole turn, or skip straight on if it never started. */
function stopTape(s: State, nominal: number) {
  if (s.phase === "play") {
    s.stop = planStop(s.x, s.v, nominal);
    s.phase = "stop";
    // Anchor every fully shown reel to the landing turn, so what is left to
    // turn only ever shrinks to zero — unwinding can't spin it back.
    for (let i = 4; i < 8; i++) if (s.share[i] === 1) s.base[i] = s.stop.land;
  } else if (s.phase === "load") {
    s.phase = "stopped";
  }
}

function releaseStop(s: State) {
  const done = s.stopped;
  s.stopped = null;
  done?.();
}

export const cassette = defineMorph<State>({
  // A touch underdamped: the shell halves meet and overlap on arrival instead of creeping shut.
  spring: { stiffness: 240, damping: 20 },
  stagger: 0.065,
  holdMs: 2100,

  init: () => ({
    phase: "load",
    x: 0,
    v: 0,
    stop: null,
    stopped: null,
    curl: 0,
    curlAnim: null,
    unwinding: null,
    leaving: false,
    shell: 0,
    beat: 0,
    base: new Array<number>(8).fill(0),
    share: new Array<number>(8).fill(0),
    cx: 0,
    path: { from: new Float64Array(0), proto: new Float64Array(0) },
    e: 0,
    drop: 0,
    thin: 0,
    eff: 0,
    tuck: 1,
    cos: 1,
    sin: 0,
    hx: 0,
    hy: 0,
    reel: false,
    thump: 1,
  }),

  frame(s, t, dt) {
    s.beat = pulse(t);

    if (s.phase === "play") {
      s.v = PLAY * (1 + WOW.amp * Math.sin(TAU * WOW.hz * t) + BEAT.surge * s.beat);
      s.x += s.v * dt;
    } else if (s.phase === "stop" && s.stop) {
      const st = s.stop;
      st.t = Math.min(st.t + dt, st.dur);
      const u = st.t / st.dur;
      const d = st.land - st.x0;
      // Hermite: leave x0 at speed v0, land on a whole turn at rest.
      s.x = st.x0 + st.v0 * st.dur * (u * u * u - 2 * u * u + u) + d * (3 * u * u - 2 * u * u * u);
      s.v = st.v0 * (3 * u * u - 4 * u + 1) + (d / st.dur) * (6 * u - 6 * u * u);
      // Natural stop: start unwinding as the tape winds down, so the
      // slow-down flows straight into the arcs.
      if (u >= UNWIND_AT && s.stopped && !s.unwinding) s.unwinding = curlTo(s, 0, UNWIND, 0.12);
      if (u >= 1) {
        s.x = st.land;
        s.v = 0;
        s.phase = "stopped";
        releaseStop(s);
      }
    }
  },

  piece(s, f) {
    s.path = travelOf(f.piece, f.logo);
    // Re-entered while folding home (same target picked up again): play on.
    if (s.leaving && !f.leaving) {
      releaseStop(s);
      s.stop = null;
      s.unwinding = null;
      s.phase = s.curl > 0 ? "play" : "load";
      if (s.phase === "play") void curlTo(s, 1, WIND);
    }
    s.leaving = f.leaving;

    const layer = layerOf(f.i);
    if (layer < 0) {
      s.reel = false;
      s.e = f.p;
      s.thin = smooth(f.p / THIN);
      // only on the way in: going home the bridge rises straight back
      s.drop = f.i > 1 ? DROP * (1 - f.leave) : 0;
      // The head bridge rides the shell's thump.
      if (f.i > 1) return;
      // Shell (rendered first): record progress, shut → press play, thump.
      s.cx = f.piece.origin[0];
      s.shell = Math.min(Math.max(f.p, 0), 1.15);
      if (s.phase === "load" && !f.leaving && f.p >= SHUT) {
        s.phase = "play";
        void curlTo(s, 1, WIND);
      }
      s.thump = 1 + BEAT.thump * s.beat * f.amt * (s.phase === "play" ? s.curl : 0);
      return;
    }

    s.reel = true;
    const floor = BLOOM[layer];
    // Own travel: logo → unwound arcs → wound reel as the curl comes in.
    const own = f.p * (floor + (1 - floor) * s.curl);
    // Never wider than the shell allows: while the case is shut the arcs wait
    // inside it, and they ride it open on the way home.
    s.eff = Math.max(own, floor * s.shell);
    s.thin = smooth(s.eff / THIN);
    // Tuck toward the middle as the arcs gather; it lets go as they wind.
    s.tuck = 1 - TUCK * (1 - s.curl) * Math.min(s.eff / floor, 1);

    const share = s.curl * f.amt;
    // While playing fully wound, re-anchor to the nearest whole turn: it is
    // invisible there, and keeps any later unwinding under half a turn.
    if (s.phase === "play" && !f.leaving && share === 1) s.base[f.i] = Math.round(s.x / 360) * 360;
    s.share[f.i] = share;
    const rad = (share * (s.x - s.base[f.i]) * Math.PI) / 180;
    s.cos = Math.cos(rad);
    s.sin = Math.sin(rad);
    s.hx = f.piece.origin[0];
    s.hy = f.piece.origin[1];
  },

  blend(s, f, _lx, _ly, tx, ty, k, out) {
    // Thin the crescent into its proto stroke where it stands...
    const { from, proto } = s.path;
    const px = from[2 * k] + (proto[2 * k] - from[2 * k]) * s.thin;
    const py = from[2 * k + 1] + (proto[2 * k + 1] - from[2 * k + 1]) * s.thin;
    if (!s.reel) {
      // ...and bend that into the shell or bridge, swelling about the logo centre on the beat.
      const e = s.e;
      const q = e + s.drop * e * (1 - e);
      const [ox, oy] = f.piece.origin;
      out[0] = px + (ox + (tx - ox) * s.thump - px) * e;
      out[1] = py + (oy + (ty - oy) * s.thump - py) * q;
      return;
    }
    // Reel: travel in a straight lerp (never twists), then turn the whole
    // in-between shape on the hub — the arcs wind up and spin.
    const e = s.eff;
    const qx = s.cx + (px + (tx - px) * e - s.cx) * s.tuck - s.hx;
    const qy = py + (ty - py) * e - s.hy;
    out[0] = s.hx + qx * s.cos - qy * s.sin;
    out[1] = s.hy + qx * s.sin + qy * s.cos;
  },

  // Natural end: tape-stop onto a whole turn while unwinding into the logo's
  // arcs inside the shell. The engine opens the shell last, so the arcs hold
  // a beat in there before the case opens — no need to wait out springs' tails.
  async beforeLeave(s) {
    if (s.phase === "play" || s.phase === "stop") {
      await new Promise<void>((resolve) => {
        s.stopped = resolve;
        stopTape(s, STOP_S);
      });
    }
    await (s.unwinding ?? curlTo(s, 0, UNWIND, 0.12));
  },

  // Interrupted: stop fast and unwind while the shapes fold home.
  onLeave(s) {
    stopTape(s, STOP_S * 0.5);
    // Nobody waits on an interrupted natural stop any more — release it.
    releaseStop(s);
    if (s.curl !== 0 && !s.unwinding) s.unwinding = curlTo(s, 0, UNWIND);
  },

  busy: (s) => s.phase === "play" || s.phase === "stop" || s.curlAnim?.state === "running",
});
