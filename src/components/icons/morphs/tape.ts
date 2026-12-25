import { CORE7_MASKS } from "./core7-masks";
import { CENTER, clamp01 } from "./fx";
import { compileSvgPath, morphPresence, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Tape (high-craft): exact traced cradled analog cassette from the approved
 * brainstorm artwork. An even-odd transparent mask carves the exact angled
 * window, twin curved side slits, oval reel hubs, center tape bridge, and
 * crisp bottom tape-head trapezoid while subtle drive teeth rotate smoothly
 * inside both clean hubs with gentle analog wow & flutter.
 */

const [CX] = CENTER;
const TAPE_CUTOUT_CP = compileSvgPath(CORE7_MASKS.tape.cutout);
const LEFT_HUB = CORE7_MASKS.tape.leftHub;
const RIGHT_HUB = CORE7_MASKS.tape.rightHub;
const REEL_SPEED = 2.3;

interface State {
  angle: number;
  time: number;
}

/** Delicate 3-tooth spline rim rotating cleanly along the inner wall of each hub. */
function reelTeeth(cx: number, cy: number, rx: number, ry: number, angle: number): string {
  const f = (n: number) => n.toFixed(1);
  let d = "";
  for (let i = 0; i < 3; i++) {
    const a = angle + (i * Math.PI * 2) / 3;
    const r0 = 0.78;
    const r1 = 1.03;
    const spread = 0.14;
    const cL = Math.cos(a - spread);
    const sL = Math.sin(a - spread);
    const cR = Math.cos(a + spread);
    const sR = Math.sin(a + spread);
    d +=
      `M${f(cx + rx * r0 * cL)} ${f(cy + ry * r0 * sL)}` +
      `L${f(cx + rx * r1 * cL)} ${f(cy + ry * r1 * sL)}` +
      `L${f(cx + rx * r1 * cR)} ${f(cy + ry * r1 * sR)}` +
      `L${f(cx + rx * r0 * cR)} ${f(cy + ry * r0 * sR)}Z`;
  }
  return d;
}

export const tape = defineMorph<State>({
  fx: { goo: 0.42, swirl: 0, pull: 0.14, wobble: 0, drag: 0.2, stretch: 0.12, hang: 0.14 },
  holdMs: 3200,

  init: () => ({ angle: 0, time: 0 }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    const run = !ctx.leaving && pres > 0.65 ? 1 : 0;
    const wow = 1 + 0.08 * Math.sin(s.time * 4.2);
    s.angle += REEL_SPEED * wow * run * dt;
    s.time += dt;
  },

  point(s, f, x, y, _k, out) {
    // Subtle warm tape-transport hum breathing across the cradled cassette
    const breath = 1 + Math.sin(s.time * 3.2) * 0.008 * f.amt;
    out[0] = CX + (x - CX) * breath;
    out[1] = 287 + (y - 287) * breath;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.42, 0.94, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    const breath = 1 + Math.sin(s.time * 3.2) * 0.008 * pres;
    const sc = pres * breath;
    return renderAffine(TAPE_CUTOUT_CP, CX, 287, sc, sc);
  },

  detail(s, ctx) {
    const pres = smoothstep(0.58, 0.96, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    const breath = 1 + Math.sin(s.time * 3.2) * 0.008 * pres;
    const lCx = CX + (LEFT_HUB.cx - CX) * pres * breath;
    const lCy = 287 + (LEFT_HUB.cy - 287) * pres * breath;
    const rCx = CX + (RIGHT_HUB.cx - CX) * pres * breath;
    const rCy = 287 + (RIGHT_HUB.cy - 287) * pres * breath;
    return (
      reelTeeth(lCx, lCy, LEFT_HUB.rx * pres * breath, LEFT_HUB.ry * pres * breath, s.angle) +
      reelTeeth(rCx, rCy, RIGHT_HUB.rx * pres * breath, RIGHT_HUB.ry * pres * breath, s.angle * 1.05 + 0.4)
    );
  },

  detailOpacity(_s, ctx) {
    return clamp01(smoothstep(0.58, 0.94, morphPresence(ctx.progress)));
  },

  busy: () => true,
});
