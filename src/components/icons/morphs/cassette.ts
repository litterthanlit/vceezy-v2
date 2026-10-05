import { animate, type AnimationPlaybackControls } from "framer-motion";
import { defineMorph } from "./types";

/**
 * Cassette: the logo's outer arcs close into a roomy brush tape shell and its
 * head bridge, the inner arcs gather inside, the case clacks shut, and they
 * wind into two small reels that play — an easy, unhurried roll with a little
 * wow, leaning into the beat. Then a tape stop lines every crescent back up,
 * they unwind into the logo's arcs inside the shell, and the case pops open
 * home.
 *
 * Every reel crescent turns on its hub. One tape position `x` drives them all,
 * each layer at an integer multiple of it (outer 2×, inner 3×), so the layers
 * swirl apart and keep clicking back into the logo "C" — and when `x` lands on
 * a whole turn they all line up at once.
 */

/** Turns of each reel layer per turn of the tape (layer 0 = outer, L1/R1). */
const RATIO = [2, 3];
/**
 * Where each layer rests while unwound, as a fraction of the way from its logo
 * arc to its reel: the logo's arcs nested inside the shell.
 */
const BLOOM = [0.6, 0.45];
/** While unwound, the arcs also tuck this much toward the middle to clear the shell. */
const TUCK = 0.12;
/** Tape speed while playing, degrees of `x` per second. */
const PLAY = 150;
/** The motor slams in this much faster, then settles to PLAY. */
const KICK = 1.5;
/** How quickly the motor settles to speed (1/s). */
const MOTOR = 1.6;
/** Wow (slow drift) and flutter (fast shimmer) on the tape speed. */
const WOW = { amp: 0.12, hz: 0.45 };
const FLUTTER = { amp: 0.03, hz: 6.5 };
/** Beat: reels surge and the shell thumps on every kick. */
const BEAT = { period: 0.75, decay: 0.16, surge: 0.35, thump: 0.018 };
/** Tape stop: a planned slow-down that lands every layer on a whole turn. */
const STOP_S = 0.85;
/** How far into a natural stop the reels start unwinding into arcs. */
const UNWIND_AT = 0.68;
/** Winding into reels / unwinding back into arcs. */
const WIND = { type: "spring", stiffness: 210, damping: 21 } as const;
const UNWIND = { type: "spring", stiffness: 260, damping: 24 } as const;
/** Shell progress at which the case counts as shut and play starts. */
const SHUT = 0.9;

type Phase = "load" | "play" | "stop" | "stopped";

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
  /** Motor speed before wow/flutter/beat. */
  motor: number;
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
  /** Beat envelope 0..1. */
  beat: number;
  /**
   * Per piece: whole-turn anchor for its rotation, and how much of the spin
   * it showed last frame. Rotation is (turn − base) × that share, so a piece
   * can be re-anchored invisibly whenever its share is exactly 1.
   */
  base: number[];
  share: number[];
  /** Logo centre (the shell's origin). */
  cx: number;
  // per-piece scratch for blend()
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
/** Reel layer of a piece index (pieces 4..7), or -1 for the shell (0, 1) and the head bridge (2, 3). */
const layerOf = (i: number) => (i < 4 ? -1 : (i >> 1) - 2);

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
    // Anchor every fully shown crescent to its own landing turn, so what is
    // left to turn only ever shrinks to zero — unwinding can't spin it back.
    for (let i = 4; i < 8; i++) if (s.share[i] === 1) s.base[i] = RATIO[layerOf(i)] * s.stop.land;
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
  spring: { stiffness: 230, damping: 19 },
  stagger: 0.065,
  holdMs: 2100,

  init: () => ({
    phase: "load",
    x: 0,
    v: 0,
    motor: 0,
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
    s.beat = Math.exp(-(t % BEAT.period) / BEAT.decay);

    if (s.phase === "play") {
      s.motor += (PLAY - s.motor) * (1 - Math.exp(-MOTOR * dt));
      const wobble = WOW.amp * Math.sin(TAU * WOW.hz * t) + FLUTTER.amp * Math.sin(TAU * FLUTTER.hz * t + 1.3);
      s.v = s.motor * (1 + wobble + BEAT.surge * s.beat);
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
      // The head bridge rides the shell's thump.
      if (f.i > 1) return;
      // Shell (rendered first): record progress, shut → press play, thump.
      s.cx = f.piece.origin[0];
      s.shell = Math.min(Math.max(f.p, 0), 1.15);
      if (s.phase === "load" && !f.leaving && f.p >= SHUT) {
        s.phase = "play";
        s.motor = s.v = PLAY * KICK;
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
    // Tuck toward the middle as the arcs gather; it lets go as they wind.
    s.tuck = 1 - TUCK * (1 - s.curl) * Math.min(s.eff / floor, 1);

    const turn = RATIO[layer] * s.x;
    const share = s.curl * f.amt;
    // While playing fully wound, re-anchor to the nearest whole turn: it is
    // invisible there, and keeps any later unwinding under half a turn.
    if (s.phase === "play" && !f.leaving && share === 1) s.base[f.i] = Math.round(turn / 360) * 360;
    s.share[f.i] = share;
    const rad = (share * (turn - s.base[f.i]) * Math.PI) / 180;
    s.cos = Math.cos(rad);
    s.sin = Math.sin(rad);
    s.hx = f.piece.origin[0];
    s.hy = f.piece.origin[1];
  },

  blend(s, f, lx, ly, tx, ty, _k, out) {
    if (!s.reel) {
      // Shell: thump around the logo centre.
      const p = f.p;
      const [ox, oy] = f.piece.origin;
      const x = ox + (tx - ox) * s.thump;
      const y = oy + (ty - oy) * s.thump;
      out[0] = lx + (x - lx) * p;
      out[1] = ly + (y - ly) * p;
      return;
    }
    // Reel: travel in a straight lerp (never twists), then turn the whole
    // in-between shape on the hub — the arcs wind up and spin.
    const e = s.eff;
    const qx = s.cx + (lx + (tx - lx) * e - s.cx) * s.tuck - s.hx;
    const qy = ly + (ty - ly) * e - s.hy;
    out[0] = s.hx + qx * s.cos - qy * s.sin;
    out[1] = s.hy + qx * s.sin + qy * s.cos;
  },

  // Natural end: tape-stop onto a whole turn while unwinding into the logo's
  // arcs inside the shell. The engine opens the shell last, so the arcs hold
  // a beat in there before the case pops — no need to wait out springs' tails.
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
