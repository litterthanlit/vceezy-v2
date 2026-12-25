import { align } from "./geometry";
import { soundIconPieces, type Piece, type SoundIconName } from "./shapes";

/** Drawing area in icon units, with room for the waves. */
const FIELD = { width: 380, height: 330 };
const STEP = 1 / 240;
const MAX_FRAME = 0.05;
/** How long a point takes to be handed from its old place to its new one. */
const HANDOVER = 0.16;
const BODY_SPRING = { stiffness: 100, damping: 13.5, tension: 1500 };
const HOLE_SPRING = { stiffness: 120, damping: 15.5, tension: 300 };
const WAVE_LIFE = 1.5;
const WAVES = [
  { delay: 0.32, weight: 25, sweep: 0.95 },
  { delay: 0.5, weight: 17, sweep: 0.86 },
];
/** While shapes change, a rim this thick stops holes breaking through the edge. */
const RIM = 7;
const RIM_LIFE = 0.75;
const DIRECTIONS = 96;
const TAU = 2 * Math.PI;

interface Weight {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** When this point sets off. */
  at: number;
}

interface Blob {
  solid: boolean;
  weights: Weight[];
}

interface Wave {
  at: number;
  weight: number;
  sweep: number;
}

const resting = ({ solid, points }: Piece): Blob => ({
  solid,
  weights: points.map(([x, y]) => ({ x, y, vx: 0, vy: 0, fromX: x, fromY: y, toX: x, toY: y, at: 0 })),
});

/**
 * The moving icon. Every outline point is a weight on a spring, tied to its
 * two neighbours, so a change leans, overshoots and settles like jelly. Each
 * change lands with two crescent waves in the shape's own outline.
 */
export class SoundIconJelly {
  private blobs: Blob[];
  private waves: Wave[] = [];
  private time = 0;
  private spare = 0;
  private changedAt = -Infinity;
  /** Which side leads; alternates so repeats do not look mechanical. */
  private side = 1;
  private pointer: { x: number; y: number } | null = null;

  constructor(private icon: SoundIconName) {
    this.blobs = soundIconPieces(icon).map(resting);
  }

  /** Picks up from wherever the points are, so it can interrupt itself. */
  show(icon: SoundIconName) {
    if (icon === this.icon) return;
    this.icon = icon;
    this.side = -this.side;
    this.changedAt = this.time;
    const next = soundIconPieces(icon);
    this.blobs.forEach(({ weights }, k) => {
      const target = align(
        weights.map((w) => [w.x, w.y] as const),
        next[k].points
      );
      const pieceDelay = k === 0 ? 0 : 0.03 + 0.018 * k;
      weights.forEach((w, i) => {
        w.fromX = w.x;
        w.fromY = w.y;
        [w.toX, w.toY] = target[i];
        w.at = this.time + pieceDelay + 0.17 * (0.5 + (this.side * (w.x * 0.8 + w.y * 0.5)) / 260);
      });
    });
    this.waves.push(...WAVES.map(({ delay, ...wave }) => ({ ...wave, at: this.time + delay })));
  }

  /** Pointer position in CSS pixels from the canvas centre; null when it leaves. */
  push(at: { x: number; y: number } | null, width: number, height: number) {
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    this.pointer = at && { x: at.x / scale, y: at.y / scale };
  }

  advance(seconds: number) {
    this.spare += Math.min(seconds, MAX_FRAME);
    for (; this.spare >= STEP; this.spare -= STEP) this.step();
    this.waves = this.waves.filter((wave) => this.time - wave.at < WAVE_LIFE);
  }

  private step() {
    this.time += STEP;
    this.blobs.forEach(({ weights }, k) => {
      const { stiffness, damping, tension } = k === 0 ? BODY_SPRING : HOLE_SPRING;
      const n = weights.length;
      const pullX = new Float64Array(n);
      const pullY = new Float64Array(n);
      weights.forEach((w, i) => {
        const u = Math.min(1, Math.max(0, (this.time - w.at) / HANDOVER));
        const ease = u * u * (3 - 2 * u);
        pullX[i] = w.fromX + (w.toX - w.fromX) * ease - w.x;
        pullY[i] = w.fromY + (w.toY - w.fromY) * ease - w.y;
      });
      weights.forEach((w, i) => {
        const a = (i + n - 1) % n;
        const b = (i + 1) % n;
        let fx = stiffness * pullX[i] - tension * ((pullX[a] + pullX[b]) / 2 - pullX[i]) - damping * w.vx;
        let fy = stiffness * pullY[i] - tension * ((pullY[a] + pullY[b]) / 2 - pullY[i]) - damping * w.vy;
        if (this.pointer) {
          const dx = w.x - this.pointer.x;
          const dy = w.y - this.pointer.y;
          const near = 22 * Math.exp(-(dx * dx + dy * dy) / 1300);
          fx += dx * near;
          fy += dy * near;
        }
        w.vx += fx * STEP;
        w.vy += fy * STEP;
      });
      for (const w of weights) {
        w.x += w.vx * STEP;
        w.y += w.vy * STEP;
      }
    });
  }

  /** Draws in one colour on a transparent canvas; holes really are holes. */
  paint(ctx: CanvasRenderingContext2D, color: string) {
    const { width, height } = ctx.canvas;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(scale, 0, 0, scale, width / 2, height / 2);
    ctx.fillStyle = ctx.strokeStyle = color;

    const outlines = this.blobs.map(({ weights }) => this.outline(weights.map((w) => this.swim(w.x, w.y))));
    this.blobs.forEach(({ solid }, k) => {
      ctx.globalCompositeOperation = solid ? "source-over" : "destination-out";
      ctx.fill(outlines[k]);
    });

    const changing = (this.time - this.changedAt) / RIM_LIFE;
    if (changing < 1) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.clip(outlines[0]);
      ctx.lineWidth = 2 * RIM * Math.sin(Math.PI * changing);
      ctx.stroke(outlines[0]);
      ctx.restore();
    }

    ctx.globalCompositeOperation = "source-over";
    if (this.waves.some((wave) => wave.at < this.time)) this.paintWaves(ctx);
  }

  private paintWaves(ctx: CanvasRenderingContext2D) {
    const reach = this.reach();
    for (const wave of this.waves) {
      const age = (this.time - wave.at) / WAVE_LIFE;
      if (age <= 0) continue;
      const distance = 9 + 50 * (1 - (1 - age) ** 2.4);
      const weight = wave.weight * Math.min(1, age * 7) * (1 - age) ** 1.3;
      for (const facing of [0, Math.PI]) {
        const outer: [number, number][] = [];
        const inner: [number, number][] = [];
        for (let k = 0; k <= 40; k++) {
          const u = k / 20 - 1;
          const angle = facing + this.side * 0.22 + u * wave.sweep;
          const slot = ((angle / TAU + 2) * DIRECTIONS) % DIRECTIONS;
          const i = Math.floor(slot);
          const radius = reach[i] + (reach[(i + 1) % DIRECTIONS] - reach[i]) * (slot - i) + distance;
          const half = (weight / 2) * (1 - u * u) ** 0.8 * (facing ? 1 : 0.8);
          outer.push(this.swim(Math.cos(angle) * (radius + half), Math.sin(angle) * (radius + half)));
          inner.unshift(this.swim(Math.cos(angle) * (radius - half), Math.sin(angle) * (radius - half)));
        }
        ctx.fill(this.outline([...outer, ...inner]));
      }
    }
  }

  /** How far the body extends in each direction, smoothed so waves leave as one curve. */
  private reach() {
    let radius = new Float32Array(DIRECTIONS);
    for (const { x, y } of this.blobs[0].weights) {
      const distance = Math.hypot(x, y);
      const slot = Math.round((Math.atan2(y, x) / TAU + 1) * DIRECTIONS);
      for (let k = -11; k <= 11; k++) {
        const j = (slot + k + DIRECTIONS) % DIRECTIONS;
        radius[j] = Math.max(radius[j], distance * Math.cos((k / DIRECTIONS) * 1.5 * Math.PI));
      }
    }
    for (let pass = 0; pass < 40; pass++) {
      radius = radius.map((r, i) => (radius.at(i - 1)! + 2 * r + radius[(i + 1) % DIRECTIONS]) / 4);
    }
    return radius;
  }

  /** A slow bend shared by the whole drawing, so holes and body lean together. */
  private swim(x: number, y: number): [number, number] {
    const t = this.time;
    return [
      x + 1.2 * Math.sin(y * 0.021 + t * 1.5) + 0.5 * Math.sin(y * 0.04 - t * 2.1),
      y + 1.1 * Math.sin(x * 0.019 - t * 1.25) + 0.5 * Math.sin(x * 0.036 + t * 1.8),
    ];
  }

  private outline(points: readonly (readonly [number, number])[]) {
    const path = new Path2D();
    const last = points[points.length - 1];
    path.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2);
    points.forEach((p, i) => {
      const next = points[(i + 1) % points.length];
      path.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) / 2, (p[1] + next[1]) / 2);
    });
    path.closePath();
    return path;
  }
}
