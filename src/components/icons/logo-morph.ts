import { animate, type AnimationPlaybackControls } from "framer-motion";
import { LOGO_PATHS } from "./logo-paths";
import type { MorphName } from "./logo-morph-data";
import { behaviors } from "./morphs";
import { createBlend, lerp, resolveFx, transit, type BlendFn } from "./morphs/fx";
import type { FrameContext, MorphBehavior, PieceFrame, SpringConfig, Vec } from "./morphs/types";

type MorphData = typeof import("./logo-morph-data");

let dataPromise: Promise<MorphData> | null = null;
/** Morph shapes are ~19kB gzipped, so they load on demand and are shared. */
export function loadMorphData() {
  dataPromise ??= import("./logo-morph-data");
  return dataPromise;
}

/** Morphing in: fast with a real overshoot. */
const SPRING_IN: SpringConfig = { stiffness: 230, damping: 15 };
/** Morphing back: snaps home harder, settles cleaner. */
const SPRING_OUT: SpringConfig = { stiffness: 280, damping: 20 };
const DEFAULT_STAGGER = 0.08;
const DEFAULT_HOLD_MS = 2600;
const HOLD_LOGO_MS = 1100;
/** Goo blur at full strength, in logo units (≈1% of the logo's width), so it scales with size. */
const GOO_UNITS = 14;

// Pieces are [L0, R0, L1, R1, L2, R2, L3, R3]; 0 is the outer ring.
// The innermost ring moves first, so every change starts at the source and
// travels outward like the signal the logo depicts.
const rank = (i: number) => 3 - Math.floor(i / 2);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The goo filter's resting values; the engine restores them when it detaches the filter. */
export const GOO_REST = { stdDeviation: "0", values: "1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" } as const;

/** The liquid-metal filter's live nodes (rendered by <VceezyLogo />). */
export interface GooFilter {
  /** Group wrapping the 8 paths; gets `filter` only while pieces are mid-flight. */
  group: SVGGElement;
  blur: SVGFEGaussianBlurElement;
  /** Alpha threshold after the blur. */
  matrix: SVGFEColorMatrixElement;
  /** `url(#id)` of the filter. */
  url: string;
}

/** Optional SVG mask + unmasked foreground detail nodes for negative-space morphs. */
export interface MorphLayers {
  /** Group wrapping the 8 paths; gets `mask` only while a cutout is active. */
  maskedGroup: SVGGElement;
  /** `url(#id)` of the cutout mask. */
  maskUrl: string;
  /** Black path inside the `<mask>` that punches transparent holes through the 8 pieces. */
  cutoutPath: SVGPathElement;
  /** Unmasked `currentColor` path drawn over the masked group (e.g. tonearm, spindle dot). */
  detailPath: SVGPathElement;
}

interface Transit {
  /** Blend used when the behaviour has none. */
  blend: BlendFn | null;
  goo: number;
  gooOut: number;
}

const transits = new WeakMap<MorphBehavior, Transit>();
function transitFor(b: MorphBehavior): Transit {
  let tr = transits.get(b);
  if (!tr) {
    if (b.blend) {
      // The behaviour owns its travel; goo only if it asks for it.
      const goo = b.fx ? (b.fx.goo ?? 0) * (b.fx.intensity ?? 1) : 0;
      tr = { blend: null, goo, gooOut: b.fx ? (b.fx.out ?? 1) : 1 };
    } else if (b.fx === false) {
      tr = { blend: lerp, goo: 0, gooOut: 0 };
    } else {
      const c = resolveFx(b.fx);
      tr = { blend: createBlend(c), goo: c.goo * c.intensity, gooOut: c.out };
    }
    transits.set(b, tr);
  }
  return tr;
}

/**
 * Drives the 8 logo paths between the exact logo and the morph shapes.
 * Writes `d` straight to the DOM each frame — no React renders — and only
 * runs a frame loop while something is moving. At rest every path holds the
 * original logo data byte-for-byte, with no filter, mask or opacity left behind.
 *
 * What a target does on screen lives in its behaviour (./morphs/*); how
 * pieces travel defaults to the transit effects in ./morphs/fx.
 */
export class LogoMorph {
  private progress = new Array<number>(8).fill(0);
  private prev = new Array<number>(8).fill(0);
  private vel = new Array<number>(8).fill(0);
  private active = new Array<boolean>(8).fill(false);
  private target: MorphName | null = null;
  private behavior: MorphBehavior | null = null;
  private transit: Transit | null = null;
  private state: unknown = null;
  private leaving = false;
  /** `leaving`, eased, for pop-free in/out differences. */
  private leave = 0;
  private anims: { controls: AnimationPlaybackControls; done: () => void }[] = [];
  private raf = 0;
  private lastFrame = 0;
  private enteredAt = 0;
  private runId = 0;
  private exact = new Array<boolean>(8).fill(true);
  private opacity = new Array<number>(8).fill(1);
  private live: Vec = [0, 0];
  private out: Vec = [0, 0];
  private gooOn = false;
  private gooKey = "";
  private maskOn = false;
  private cutoutD = "";
  private detailD = "";
  private detailOp = 1;
  private pxPerUnit = 0.5;
  private ctx: FrameContext = { leaving: false, leave: 0, progress: this.progress };

  constructor(
    private paths: () => (SVGPathElement | null)[],
    private data: MorphData,
    private goo: () => GooFilter | null = () => null,
    private layers: () => MorphLayers | null = () => null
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

  /**
   * Go to `name` and hold it — its live motion keeps playing until told
   * otherwise. `null` settles back onto the exact logo. Switching between
   * shapes passes through the logo so pieces never jump between two targets.
   * Cancels any running sequence.
   */
  async show(name: MorphName | null) {
    const id = ++this.runId;
    if (!name) return this.morphTo(null);
    if (this.target && this.target !== name && this.moving()) {
      await this.morphTo(null);
      if (id !== this.runId) return;
    }
    await this.morphTo(name);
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
    this.setGoo(0);
    this.setLayers("", "", 1);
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
    this.active.fill(false);
  }

  private morphTo(name: MorphName | null) {
    // Pieces caught mid-flight turn around at once and keep their momentum;
    // only pieces launching from rest wait for their ring's stagger.
    const flying = this.active.slice();
    this.stopAnims();
    if (name) {
      if (this.target !== name) {
        this.target = name;
        this.behavior = behaviors[name];
        this.transit = transitFor(this.behavior);
        this.state = this.behavior.init();
        this.enteredAt = performance.now() / 1000;
        if (!this.moving()) this.leave = 0;
        this.leaving = false;
        this.behavior.onEnter?.(this.state);
      } else if (this.leaving) {
        // Re-entered while morphing back: keep the state, pick the shape up again.
        this.leaving = false;
        this.behavior?.onEnter?.(this.state);
      }
    } else if (this.behavior && !this.leaving) {
      this.leaving = true;
      this.behavior.onLeave?.(this.state);
    }
    this.measure();

    const b = this.behavior;
    const spring = name ? (b?.spring ?? SPRING_IN) : (b?.leaveSpring ?? b?.spring ?? SPRING_OUT);
    const stagger = name ? (b?.stagger ?? DEFAULT_STAGGER) : (b?.leaveStagger ?? b?.stagger ?? DEFAULT_STAGGER);
    const to = name ? 1 : 0;
    const runs = this.progress.map(
      (from, i) =>
        new Promise<void>((resolve) => {
          if (from === to) return resolve();
          this.active[i] = true;
          const entry = {
            done: resolve,
            controls: animate(from, to, {
              type: "spring",
              ...spring,
              delay: flying[i] ? 0 : rank(i) * stagger,
              velocity: flying[i] ? this.vel[i] : 0,
              onUpdate: (v) => (this.progress[i] = v),
              onComplete: () => {
                this.progress[i] = to;
                this.active[i] = false;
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
        this.transit = null;
        this.state = null;
        this.leaving = false;
      }
    });
  }

  /** Screen pixels per logo unit — keeps the goo edge ~1px soft at any size. */
  private measure() {
    const svg = this.goo()?.group.ownerSVGElement;
    const vb = svg?.viewBox.baseVal;
    const w = svg?.getBoundingClientRect().width;
    if (vb?.width && w) this.pxPerUnit = w / vb.width;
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
    const blend = b?.blend ?? this.transit?.blend ?? lerp;
    let goo = 0;

    this.leave += ((this.leaving ? 1 : 0) - this.leave) * (dt ? 1 - Math.exp(-dt * 14) : 0);
    if (b && target && b.frame) {
      this.ctx.leaving = this.leaving;
      this.ctx.leave = this.leave;
      b.frame(s, t, dt, this.ctx);
    }

    for (let i = 0; i < 8; i++) {
      const p = this.progress[i];
      // Velocity: finite difference, lightly smoothed; exactly 0 once a piece settles.
      if (!this.active[i] || dt === 0) {
        if (!this.active[i]) this.vel[i] = 0;
      } else {
        this.vel[i] += ((p - this.prev[i]) / dt - this.vel[i]) * 0.6;
      }
      this.prev[i] = p;

      const el = els[i];
      if (!el) continue;

      if (!b || !target || p === 0) {
        if (!this.exact[i]) {
          el.setAttribute("d", LOGO_PATHS[i]);
          this.exact[i] = true;
        }
        this.setOpacity(el, i, 1);
        continue;
      }

      const f: PieceFrame = {
        i,
        p,
        amt: clamp01(p),
        t,
        leaving: this.leaving,
        leave: this.leave,
        piece: target[i],
        v: this.vel[i],
        logo: logo[i],
      };
      b.piece?.(s, f);
      goo = Math.max(goo, transit(p));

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
        blend(s, f, from[k], from[k + 1], live[0], live[1], k >> 1, out);
        d += (k ? "L" : "") + out[0].toFixed(1) + " " + out[1].toFixed(1);
      }
      el.setAttribute("d", d + "Z");
      this.exact[i] = false;
      this.setOpacity(el, i, b.opacity ? clamp01(b.opacity(s, f)) : 1);
    }

    const tr = this.transit;
    this.setGoo(tr ? goo * tr.goo * (1 + (tr.gooOut - 1) * this.leave) : 0);

    const activeMorph = Boolean(b && target && this.progress.some((p) => p !== 0));
    const cutoutD = activeMorph && b?.cutout ? b.cutout(s, this.ctx) : "";
    const detailD = activeMorph && b?.detail ? b.detail(s, this.ctx) : "";
    const detailOp = activeMorph && b?.detailOpacity ? clamp01(b.detailOpacity(s, this.ctx)) : 1;
    this.setLayers(cutoutD, detailD, detailOp, b?.cutoutRule);
  }

  /** Drive the transparent cutout mask and unmasked foreground detail path. */
  private setLayers(cutoutD: string, detailD: string, detailOp: number, cutoutRule = "evenodd") {
    const layers = this.layers();
    if (!layers) return;

    if (cutoutD !== this.cutoutD) {
      this.cutoutD = cutoutD;
      layers.cutoutPath.setAttribute("d", cutoutD);
      layers.cutoutPath.setAttribute("fill-rule", cutoutRule);
    }
    const wantMask = cutoutD.length > 0;
    if (wantMask !== this.maskOn) {
      this.maskOn = wantMask;
      if (wantMask) layers.maskedGroup.setAttribute("mask", layers.maskUrl);
      else layers.maskedGroup.removeAttribute("mask");
    }

    if (detailD !== this.detailD) {
      this.detailD = detailD;
      layers.detailPath.setAttribute("d", detailD);
    }
    if (detailOp !== this.detailOp) {
      this.detailOp = detailOp;
      if (detailOp === 1) layers.detailPath.removeAttribute("opacity");
      else layers.detailPath.setAttribute("opacity", detailOp.toFixed(3));
    }
  }

  /** Drive the melt filter; fully removed whenever it would be (almost) invisible. */
  private setGoo(g: number) {
    const goo = this.goo();
    if (!goo) return;
    if (g < 0.03) {
      if (this.gooOn) {
        goo.group.removeAttribute("filter");
        goo.blur.setAttribute("stdDeviation", GOO_REST.stdDeviation);
        goo.matrix.setAttribute("values", GOO_REST.values);
        this.gooOn = false;
        this.gooKey = "";
      }
      return;
    }
    const sigma = g * GOO_UNITS;
    // Threshold slope so the re-hardened edge stays ~1px soft; slope 1 = no threshold,
    // so the filter fades continuously into "just a hairline blur" as g → 0.
    const slope = Math.max(1, sigma * this.pxPerUnit * 2.5);
    const key = sigma.toFixed(1) + slope.toFixed(1);
    if (key !== this.gooKey) {
      this.gooKey = key;
      goo.blur.setAttribute("stdDeviation", sigma.toFixed(1));
      goo.matrix.setAttribute("values", `1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${slope.toFixed(1)} ${((1 - slope) / 2).toFixed(2)}`);
    }
    if (!this.gooOn) {
      goo.group.setAttribute("filter", goo.url);
      this.gooOn = true;
    }
  }

  private setOpacity(el: SVGPathElement, i: number, v: number) {
    if (this.opacity[i] === v) return;
    this.opacity[i] = v;
    if (v === 1) el.removeAttribute("opacity");
    else el.setAttribute("opacity", v.toFixed(3));
  }
}
