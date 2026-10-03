import { animate, type AnimationPlaybackControls } from "framer-motion";
import { LOGO_PATHS } from "./logo-paths";
import type { MorphName } from "./logo-morph-data";
import { behaviors } from "./morphs";
import type { MorphBehavior, PieceFrame, Vec } from "./morphs/types";

type MorphData = typeof import("./logo-morph-data");

let dataPromise: Promise<MorphData> | null = null;
/** Morph shapes are ~19kB gzipped, so they load on demand and are shared. */
export function loadMorphData() {
  dataPromise ??= import("./logo-morph-data");
  return dataPromise;
}

const DEFAULT_SPRING = { stiffness: 140, damping: 20 };
const DEFAULT_STAGGER = 0.08;
const DEFAULT_HOLD_MS = 2600;
const HOLD_LOGO_MS = 1100;

// Pieces are [L0, R0, L1, R1, L2, R2, L3, R3]; 0 is the outer ring.
// The innermost ring moves first, so every change starts at the source and
// travels outward like the signal the logo depicts.
const rank = (i: number) => 3 - Math.floor(i / 2);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Drives the 8 logo paths between the exact logo and the morph shapes.
 * Writes `d` straight to the DOM each frame — no React renders — and only
 * runs a frame loop while something is moving. At rest every path holds the
 * original logo data byte-for-byte.
 *
 * What a target does on screen lives in its behaviour (./morphs/*).
 */
export class LogoMorph {
  private progress = new Array<number>(8).fill(0);
  private target: MorphName | null = null;
  private behavior: MorphBehavior | null = null;
  private state: unknown = null;
  private leaving = false;
  private anims: { controls: AnimationPlaybackControls; done: () => void }[] = [];
  private raf = 0;
  private lastFrame = 0;
  private enteredAt = 0;
  private runId = 0;
  private exact = new Array<boolean>(8).fill(true);
  private opacity = new Array<number>(8).fill(1);
  private live: Vec = [0, 0];
  private out: Vec = [0, 0];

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
        await sleep(behaviors[name].holdMs ?? DEFAULT_HOLD_MS);
        if (!alive()) return;
        await this.behavior?.beforeLeave?.(this.state);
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

  private morphTo(name: MorphName | null) {
    this.stopAnims();
    if (name) {
      if (this.target !== name) {
        this.target = name;
        this.behavior = behaviors[name];
        this.state = this.behavior.init();
        this.enteredAt = performance.now() / 1000;
      }
      this.leaving = false;
    } else if (this.behavior && !this.leaving) {
      this.leaving = true;
      this.behavior.onLeave?.(this.state);
    }

    const b = this.behavior;
    const spring = b?.spring ?? DEFAULT_SPRING;
    const stagger = b?.stagger ?? DEFAULT_STAGGER;
    const to = name ? 1 : 0;
    const runs = this.progress.map(
      (from, i) =>
        new Promise<void>((resolve) => {
          if (from === to) return resolve();
          const entry = {
            done: resolve,
            controls: animate(from, to, {
              type: "spring",
              ...spring,
              delay: rank(i) * stagger,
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
      if (!name && this.progress.every((p) => p === 0)) {
        this.target = null;
        this.behavior = null;
        this.state = null;
        this.leaving = false;
      }
    });
  }

  private startLoop() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.05) : 0;
    this.lastFrame = now;
    this.render(now / 1000, dt);

    const busy = this.behavior?.busy?.(this.state) ?? false;
    if (this.moving() || (busy && this.target)) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      this.raf = 0;
      this.lastFrame = 0;
      this.render(now / 1000, 0);
    }
  };

  private render(now: number, dt: number) {
    const els = this.paths();
    const b = this.behavior;
    const s = this.state;
    const target = this.target ? this.data.morphTargets[this.target] : null;
    const logo = this.data.logoPoints;
    const t = now - this.enteredAt;
    const live = this.live;
    const out = this.out;

    if (b && target) b.frame?.(s, t, dt);

    for (let i = 0; i < 8; i++) {
      const el = els[i];
      if (!el) continue;
      const p = this.progress[i];

      if (!b || !target || p === 0) {
        if (!this.exact[i]) {
          el.setAttribute("d", LOGO_PATHS[i]);
          this.exact[i] = true;
        }
        this.setOpacity(el, i, 1);
        continue;
      }

      const f: PieceFrame = { i, p, amt: clamp01(p), t, leaving: this.leaving, piece: target[i] };
      b.piece?.(s, f);

      const from = logo[i];
      const to = f.piece.pts;
      let d = "M";
      for (let k = 0; k < to.length; k += 2) {
        const tx0 = to[k];
        const ty0 = to[k + 1];
        if (b.point) b.point(s, f, tx0, ty0, k >> 1, live);
        else {
          live[0] = tx0;
          live[1] = ty0;
        }
        const lx = from[k];
        const ly = from[k + 1];
        if (b.blend) b.blend(s, f, lx, ly, live[0], live[1], k >> 1, out);
        else {
          out[0] = lx + (live[0] - lx) * p;
          out[1] = ly + (live[1] - ly) * p;
        }
        d += (k ? "L" : "") + out[0].toFixed(1) + " " + out[1].toFixed(1);
      }
      el.setAttribute("d", d + "Z");
      this.exact[i] = false;
      this.setOpacity(el, i, b.opacity ? clamp01(b.opacity(s, f)) : 1);
    }
  }

  private setOpacity(el: SVGPathElement, i: number, v: number) {
    if (this.opacity[i] === v) return;
    this.opacity[i] = v;
    if (v === 1) el.removeAttribute("opacity");
    else el.setAttribute("opacity", v.toFixed(3));
  }
}
