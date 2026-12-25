import { CORE7_MASKS } from "./core7-masks";
import { CENTER, clamp01 } from "./fx";
import { compileSvgPath, morphPresence, polyPath, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Knob (high-craft): exact traced 3D beveled synthesizer rotary dial cradled
 * inside the outer VCEEZY crescents. All 10 sculpted 3D beveled skirt ribs
 * render with exact traced fidelity while a razor-sharp transparent V-wedge
 * pointer smoothly sweeps across the elevated circular top cap like a live
 * Moog filter cutoff, widening the outer VCEEZY crescents as the filter opens.
 */

const [CX] = CENTER;
const { cx: CAP_CX, cy: CAP_CY, rx: CAP_RX, ry: CAP_RY } = CORE7_MASKS.knob.capBox;
const EXTRA_RIBS_CP = CORE7_MASKS.knob.extraRibs.map(compileSvgPath);

interface State {
  time: number;
  dialAngle: number;
  filterOpen: number;
  role: string;
}

export const knob = defineMorph<State>({
  fx: { goo: 0.25, swirl: 0, pull: 0.08, wobble: 0, drag: 0.16, stretch: 0.08, hang: 0.1 },
  holdMs: 3200,

  init: () => ({ time: 0, dialAngle: -0.76, filterOpen: 0, role: "cap" }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    if (!ctx.leaving && pres > 0.68) s.time += dt;
    // Starts at the exact approved resting ~1:30 notch angle (-0.76 rad), sweeps smoothly to ~10:30 and back
    const wave = 0.5 - 0.5 * Math.cos(s.time * 1.45);
    const eased = wave * wave * (3 - 2 * wave);
    s.filterOpen = eased;
    s.dialAngle = -0.76 - 1.62 * eased;
  },

  piece(s, f) {
    s.role = String(f.piece.meta?.role ?? "cap");
  },

  point(s, f, x, y, _k, out) {
    if (s.role === "cradle") {
      // Outer VCEEZY crescents subtly widen as the filter cutoff opens
      const spread = 1 + s.filterOpen * 0.036 * f.amt;
      out[0] = CX + (x - CX) * spread;
      out[1] = 293 + (y - 293) * (1 + (spread - 1) * 0.45);
      return;
    }
    out[0] = x;
    out[1] = y;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.42, 0.94, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    // Razor-clean V-wedge indicator notch sweeping across the elevated top cap
    const a = s.dialAngle;
    const spread = 0.135 * pres;
    const rRim = 1.08;
    const pCenter: [number, number] = [CAP_CX + 6 * Math.cos(a), CAP_CY + 4 * Math.sin(a)];
    const pRim1: [number, number] = [
      CAP_CX + CAP_RX * rRim * Math.cos(a - spread),
      CAP_CY + CAP_RY * rRim * Math.sin(a - spread),
    ];
    const pRim2: [number, number] = [
      CAP_CX + CAP_RX * rRim * Math.cos(a + spread),
      CAP_CY + CAP_RY * rRim * Math.sin(a + spread),
    ];
    return polyPath([pCenter, pRim1, pRim2]);
  },

  detail(_s, ctx) {
    const pres = smoothstep(0.45, 0.96, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    // Render the 6 upper/side exact traced 3D beveled skirt ribs scaling cleanly from center
    const sc = 0.86 + 0.14 * pres;
    let d = "";
    for (let i = 0; i < EXTRA_RIBS_CP.length; i++) {
      d += renderAffine(EXTRA_RIBS_CP[i], CX, 288, sc, sc);
    }
    return d;
  },

  detailOpacity(_s, ctx) {
    return clamp01(smoothstep(0.45, 0.9, morphPresence(ctx.progress)));
  },

  busy: () => true,
});
