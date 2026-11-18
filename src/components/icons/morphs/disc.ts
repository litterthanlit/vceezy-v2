import type { MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { CENTER, clamp01 } from "./fx";
import { defineMorph } from "./types";

/**
 * Disc: a record on the logo's ground plane.
 *
 * In: each pair of crescents closes into one ring of the disc, and the disc
 * starts to turn as the rings land, so nothing is turned while the pieces are
 * still near the logo.
 *
 * Hold: the whole disc spins clockwise in its plane at 33⅓ rpm, so the gaps
 * between the crescent tips sweep round. A slight wow, once per turn like an
 * off-centre pressing, keeps it from reading as a loading spinner.
 *
 * Out: the spin coasts down while the pieces open back into the logo, and the
 * turn left over settles onto the nearest half turn as they go. A ring turned
 * half a turn is the same ring with its halves swapped, so at an odd half turn
 * each piece opens into its partner's crescent; the two paths draw the same
 * logo, so handing them back to their own crescents at rest can't be seen.
 * A natural exit waits until the coast will end near a half turn.
 *
 * The rings come from scripts/icons/morphs/disc.mjs, drawn flat and squashed
 * to `k` of their height; the spin happens in the flat plane (un-squash,
 * turn, re-squash), so the rings keep thinning toward the near and far edges.
 */

const [CX, CY] = CENTER;
const TAU = Math.PI * 2;
const N = 128;

/** The platter starts once every piece is this far into the morph: the rings are landing, not travelling. */
const ARRIVED = 0.9;
/** Hold speed (rad/s): 33⅓ rpm, one turn every 1.8 s. */
const OMEGA = TAU / 1.8;
/** Spin-up time constant on entry (s): the platter gathers speed as the rings land. */
const SPIN_UP = 0.5;
/** Coast time constant on leaving (s): about a sixth of a turn more of drift. */
const COAST = 0.3;
/** Wow: speed swings this share either way, once per turn. Felt more than seen. */
const WOW = 0.04;
/**
 * Pieces only carry the disc's turn above this much progress. The leftover turn then unwinds while
 * they still lie flat on the plane, where turning reads as a record; nearer the logo they stretch
 * when un-squashed, and turning them shears them across the stage. The smoothstep up to 1 also
 * eases in flat, so the turn doesn't hitch when an overshooting spring clamps amt at 1.
 */
const TURN_FROM = 0.2;
/** A natural exit leaves once the coast will end this close to a half turn (rad): a short settle. */
const ALIGN = 0.2;

// ---- geometry ------------------------------------------------------------------------

interface PieceData {
  k: number;
  /** Index shift onto the partner piece: the partner's point (k + shift) is this piece's point k turned half a turn. */
  shift: number;
}

const cache = new WeakMap<MorphPiece, PieceData>();

function pieceData(piece: MorphPiece, partner: MorphPiece): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const a = piece.pts;
  const b = partner.pts;
  let shift = 0;
  let best = Infinity;
  for (let c = 0; c < N; c++) {
    let e = 0;
    for (let k = 0; k < N && e < best; k++) {
      const j = 2 * ((k + c) % N);
      e += (2 * CX - a[2 * k] - b[j]) ** 2 + (2 * CY - a[2 * k + 1] - b[j + 1]) ** 2;
    }
    if (e < best) {
      best = e;
      shift = c;
    }
  }
  d = { k: need(piece.meta, "k", "disc"), shift };
  cache.set(piece, d);
  return d;
}

/** Distance from `a` to the nearest half turn (rad). */
const offHalf = (a: number) => Math.abs(a - Math.round(a / Math.PI) * Math.PI);

// ---- state ---------------------------------------------------------------------------

interface State {
  /** Spin angle (rad, clockwise on screen) and speed as a share of OMEGA. */
  angle: number;
  spin: number;
  /**
   * The half turn a piece is anchored to: it is drawn turned by home + (angle − home) × (a smoothstep
   * of amt), so near the logo it sits turned by exactly home. 0 coming in; going out, the half turn
   * nearest where the coast will carry it, so what's left to make up while opening is under a quarter
   * turn either way. At an odd half turn each piece opens into its partner's crescent. Only changes
   * while every piece sits exactly on the disc, where neither the turn nor the logo it opens into shows.
   */
  home: number;
  /** The platter has started (on arrival); stays on through a re-entry. */
  started: boolean;
  /** Every piece sat exactly on the disc (p = 1) last frame. */
  full: boolean;
  release: (() => void) | null;
  /** Each piece and its logo outline, as last seen, so a piece can open into its partner's crescent. */
  pieces: (MorphPiece | null)[];
  logos: (readonly number[] | null)[];
  // per piece, set in piece()
  k: number;
  cos: number;
  sin: number;
  /** The partner's logo outline when opening into it (odd half turn), else null; and the index shift onto it. */
  src: readonly number[] | null;
  shift: number;
}

/** The coast will end this far past where the platter is now (rad). */
const drift = (s: State) => OMEGA * s.spin * COAST;

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

export const disc = defineMorph<State>({
  // Critically damped and unhurried: the turn left to make up spreads over the opening.
  leaveSpring: { stiffness: 60, damping: 15.5 },
  // Every ring opens together, so the turning disc stays one rigid record instead of twisting.
  leaveStagger: 0,

  init: () => ({
    angle: 0,
    spin: 0,
    home: 0,
    started: false,
    full: false,
    release: null,
    pieces: new Array<MorphPiece | null>(8).fill(null),
    logos: new Array<readonly number[] | null>(8).fill(null),
    k: 1,
    cos: 1,
    sin: 0,
    src: null,
    shift: 0,
  }),

  onEnter: settle,

  frame(s, _t, dt, ctx) {
    if (!s.started && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.started = true;
    if (dt && s.started) s.spin += ((ctx.leaving ? 0 : 1) - s.spin) * (1 - Math.exp(-dt / (ctx.leaving ? COAST : SPIN_UP)));
    s.angle += OMEGA * s.spin * (1 + WOW * Math.sin(s.angle)) * dt;
    s.full = ctx.progress.every((p) => p === 1);
    // Holding: rewind to the first turn and anchor square, unseen since every piece is drawn at `angle`.
    if (s.full && !ctx.leaving) {
      s.angle %= TAU;
      s.home = 0;
    }
    if (s.release && offHalf(s.angle + drift(s)) < ALIGN) settle(s);
  },

  // Leaving from the hold: anchor to the half turn the coast will end nearest. Every piece still sits
  // exactly on the disc, so this can't move anything. Interrupted mid-entry, home stays put.
  onLeave(s) {
    settle(s);
    if (s.full) s.home = Math.round((s.angle + drift(s)) / Math.PI) * Math.PI;
  },

  piece(s, f) {
    s.pieces[f.i] = f.piece;
    s.logos[f.i] = f.logo;
    const u = clamp01((f.amt - TURN_FROM) / (1 - TURN_FROM));
    const a = s.home + (s.angle - s.home) * u * u * (3 - 2 * u);
    s.cos = Math.cos(a);
    s.sin = Math.sin(a);
    const partner = s.pieces[f.i ^ 1];
    const odd = Math.round(s.home / Math.PI) % 2 !== 0;
    // Odd half turns only start from the hold, by when every piece and logo has been seen.
    const d = odd && partner ? pieceData(f.piece, partner) : null;
    s.k = d?.k ?? need(f.piece.meta, "k", "disc");
    s.src = d ? s.logos[f.i ^ 1] : null;
    s.shift = d?.shift ?? 0;
  },

  // A rigid turn of the in-between shape in the disc's plane. Turning only the target would send
  // each outline point across to its twin on the far side, and the travelling shape would tear.
  // Opening into the partner's crescent: start from it turned back half a turn, so the home turn
  // lands it exactly on the partner's crescent.
  blend(s, f, lx, ly, tx, ty, k, out) {
    if (s.src) {
      const j = 2 * ((k + s.shift) % N);
      lx = 2 * CX - s.src[j];
      ly = 2 * CY - s.src[j + 1];
    }
    const ux = lx + (tx - lx) * f.p - CX;
    const uy = (ly + (ty - ly) * f.p - CY) / s.k;
    out[0] = CX + ux * s.cos - uy * s.sin;
    out[1] = CY + (ux * s.sin + uy * s.cos) * s.k;
  },

  // Natural end: let the coast line up with a half turn, so the disc settles rather than snaps.
  beforeLeave(s) {
    if (!s.started) return Promise.resolve();
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  // Spinning for as long as it is on screen.
  busy: () => true,
});
