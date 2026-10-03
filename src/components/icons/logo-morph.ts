import { animate, type AnimationPlaybackControls } from "framer-motion";
import { LOGO_PATHS } from "./logo-paths";
import type { MorphName } from "./logo-morph-data";

type MorphData = typeof import("./logo-morph-data");

let dataPromise: Promise<MorphData> | null = null;
/** Morph shapes are ~19kB gzipped, so they load on demand and are shared. */
export function loadMorphData() {
  dataPromise ??= import("./logo-morph-data");
  return dataPromise;
}

const MORPH_SPRING = { type: "spring", stiffness: 140, damping: 20 } as const;
const SPIN_SPRING = { type: "spring", stiffness: 60, damping: 18 } as const;
const STAGGER = 0.08;
const HOLD_SHAPE_MS = 2600;
const HOLD_LOGO_MS = 1100;

// Pieces are [L0, R0, L1, R1, L2, R2, L3, R3]; 0 is the outer ring.
// The innermost ring moves first, so every change starts at the source and
// travels outward like the signal the logo depicts.
const ring = (i: number) => Math.floor(i / 2);
const rank = (i: number) => 3 - ring(i);

// Per-bar rhythm for the waveform so the bars never move in lockstep.
const BAR_SPEED = [5.1, 6.7, 4.3, 7.9, 5.6, 4.8, 7.2, 6.1];
const BAR_PHASE = [0.0, 1.9, 3.7, 0.8, 2.6, 4.4, 1.3, 3.1];
const BEAT_S = 0.5; // 120 bpm kick for the woofer

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Drives the 8 logo paths between the exact logo and the morph shapes.
 * Writes `d` straight to the DOM each frame — no React renders — and only
 * runs a frame loop while something is moving. At rest every path holds the
 * original logo data byte-for-byte.
 */
export class LogoMorph {
  private progress = new Array<number>(8).fill(0);
  private target: MorphName | null = null;
  private anims: { controls: AnimationPlaybackControls; done: () => void }[] = [];
  private spin = 0;
  private spinning = false;
  private spinAnim: AnimationPlaybackControls | null = null;
  private raf = 0;
  private lastFrame = 0;
  private shapeStart = 0;
  private runId = 0;
  private exact = new Array<boolean>(8).fill(true);

  constructor(
    private paths: () => (SVGPathElement | null)[],
    private data: MorphData
  ) {}

  /**
   * Play `sequence` (logo → shape → logo → next shape …), optionally forever.
   * `leadIn` holds on the logo before the first shape (for autoplay).
   */
  async play(sequence: readonly MorphName[], { loop = true, leadIn = false } = {}) {
    const id = ++this.runId;
    const alive = () => id === this.runId;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // Coming back mid-way from a different shape: land on the logo first so
    // pieces never jump between two targets.
    if (this.target && this.target !== sequence[0] && this.moving()) {
      await this.morphTo(null);
      if (!alive()) return;
    }

    let first = !leadIn;
    do {
      for (const name of sequence) {
        if (!first) {
          await sleep(HOLD_LOGO_MS);
          if (!alive()) return;
        }
        first = false;
        await this.morphTo(name);
        if (!alive()) return;
        await sleep(HOLD_SHAPE_MS);
        if (!alive()) return;
        await this.settleSpin();
        if (!alive()) return;
        await this.morphTo(null);
        if (!alive()) return;
      }
    } while (loop);
  }

  /** Stop the sequence and settle back onto the exact logo. */
  stop() {
    this.runId++;
    return this.morphTo(null);
  }

  destroy() {
    this.runId++;
    this.stopAnims();
    this.spinAnim?.stop();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private moving() {
    return this.progress.some((p) => p !== 0) || this.anims.length > 0;
  }

  private stopAnims() {
    for (const a of this.anims) {
      a.controls.stop();
      a.done();
    }
    this.anims = [];
  }

  /** Let the reels coast to a stop on a whole turn, like a tape stopping. */
  private settleSpin() {
    if (!this.spinning) return Promise.resolve();
    this.spinning = false;
    const rest = Math.ceil(this.spin / 360) * 360;
    this.spinAnim?.stop();
    return new Promise<void>((resolve) => {
      this.spinAnim = animate(this.spin, rest, {
        ...SPIN_SPRING,
        onUpdate: (v) => (this.spin = v),
        onComplete: resolve,
        onStop: resolve,
      });
      this.startLoop();
    });
  }

  private morphTo(name: MorphName | null) {
    this.stopAnims();
    if (name) {
      if (this.target !== name) {
        this.spinAnim?.stop();
        this.target = name;
        this.shapeStart = performance.now() / 1000;
        this.spin = 0;
      }
      this.spinning = name === "cassette";
    } else {
      // Interrupted mid-spin (e.g. hover ended): ease the reels round to a
      // whole turn so they line back up with the logo arcs.
      this.spinning = false;
      const rest = Math.ceil(this.spin / 360) * 360;
      if (this.spin !== rest) {
        this.spinAnim?.stop();
        this.spinAnim = animate(this.spin, rest, { ...SPIN_SPRING, onUpdate: (v) => (this.spin = v) });
      }
    }

    const to = name ? 1 : 0;
    const runs = this.progress.map(
      (from, i) =>
        new Promise<void>((resolve) => {
          if (from === to) return resolve();
          const entry = {
            done: resolve,
            controls: animate(from, to, {
              ...MORPH_SPRING,
              delay: rank(i) * STAGGER,
              onUpdate: (v) => (this.progress[i] = v),
              onComplete: () => {
                this.progress[i] = to;
                this.anims = this.anims.filter((a) => a !== entry);
                resolve();
              },
            }),
          };
          this.anims.push(entry);
        })
    );
    this.startLoop();
    return Promise.all(runs).then(() => {
      if (!name && this.progress.every((p) => p === 0)) this.target = null;
    });
  }

  private startLoop() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.05) : 0;
    this.lastFrame = now;
    if (this.spinning) this.spin += dt * 150;
    this.render(now / 1000);

    if (this.moving() || this.spinning || this.spinAnim?.state === "running") {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      this.raf = 0;
      this.lastFrame = 0;
      this.render(now / 1000);
    }
  };

  private render(t: number) {
    const els = this.paths();
    const target = this.target ? this.data.morphTargets[this.target] : null;
    const logo = this.data.logoPoints;
    const time = t - this.shapeStart;

    for (let i = 0; i < 8; i++) {
      const el = els[i];
      if (!el) continue;
      const p = this.progress[i];

      if (!target || p === 0) {
        if (!this.exact[i]) {
          el.setAttribute("d", LOGO_PATHS[i]);
          this.exact[i] = true;
        }
        continue;
      }

      const piece = target[i];
      const [ox, oy] = piece.origin;
      const amt = clamp01(p);
      const from = logo[i];
      const to = piece.pts;

      // Live motion layered on the target, scaled by how far the morph is in.
      let sx = 1;
      let sy = 1;
      let cos = 1;
      let sin = 0;
      if (this.target === "waveform") {
        const wave = 0.6 * Math.sin(time * BAR_SPEED[i] + BAR_PHASE[i]) + 0.4 * Math.sin(time * BAR_SPEED[i] * 1.7 + BAR_PHASE[i] * 2);
        sy = 1 + (0.72 + 0.28 * wave - 1) * amt;
      } else if (this.target === "bass") {
        // inner ring kicks first, the outer rings follow a beat-fraction later
        const beat = (((time - rank(i) * 0.03) % BEAT_S) + BEAT_S) % BEAT_S;
        const kick = Math.exp(-beat / 0.08);
        sx = sy = 1 + 0.085 * kick * amt;
      } else if (piece.spin) {
        const a = (this.spin * Math.PI) / 180;
        cos = Math.cos(a);
        sin = Math.sin(a);
      }

      let d = "M";
      for (let k = 0; k < to.length; k += 2) {
        const dx = (to[k] - ox) * sx;
        const dy = (to[k + 1] - oy) * sy;
        const tx = ox + dx * cos - dy * sin;
        const ty = oy + dx * sin + dy * cos;
        const x = from[k] + (tx - from[k]) * p;
        const y = from[k + 1] + (ty - from[k + 1]) * p;
        d += (k ? "L" : "") + x.toFixed(1) + " " + y.toFixed(1);
      }
      el.setAttribute("d", d + "Z");
      this.exact[i] = false;
    }
  }
}
