/**
 * Tiny allocation-light SVG path helpers for dynamic negative-space cutouts
 * and unmasked foreground detail paths (used by Core 7 morph behaviours).
 */

const f = (n: number) => n.toFixed(1);

/** Closed axis-aligned ellipse path. */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  if (rx <= 0.5 || ry <= 0.5) return "";
  return `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
}

/** Closed polygon path from [x, y] pairs. */
export function polyPath(pts: readonly [number, number][]): string {
  if (pts.length < 3) return "";
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])} ${f(pts[i][1])}`;
  return d + "Z";
}

/** Pre-parsed absolute M/L/C/Z path for fast 60fps affine transforms. */
export interface CompiledPath {
  cmds: string[];
  coords: Float64Array;
}

export function compileSvgPath(d: string): CompiledPath {
  const tokens = d.match(/[MLCZ]|-?\d+(?:\.\d+)?/g) ?? [];
  const cmds: string[] = [];
  const nums: number[] = [];
  let i = 0;
  let cmd = "";
  while (i < tokens.length) {
    const tk = tokens[i];
    if (tk === "M" || tk === "L" || tk === "C" || tk === "Z") {
      cmd = tk;
      i++;
      if (cmd === "Z") {
        cmds.push("Z");
        continue;
      }
    }
    if (cmd === "M" || cmd === "L") {
      cmds.push(cmd);
      nums.push(parseFloat(tokens[i++]), parseFloat(tokens[i++]));
      if (cmd === "M") cmd = "L";
    } else if (cmd === "C") {
      cmds.push("C");
      for (let k = 0; k < 6; k++) nums.push(parseFloat(tokens[i++]));
    }
  }
  return { cmds, coords: Float64Array.from(nums) };
}

/** Render a compiled SVG path with a 2D affine matrix around origin (ox, oy). */
export function renderAffine(
  cp: CompiledPath,
  ox: number,
  oy: number,
  scaleX = 1,
  scaleY = scaleX,
  rotRad = 0,
  dx = 0,
  dy = 0
): string {
  const cos = rotRad ? Math.cos(rotRad) : 1;
  const sin = rotRad ? Math.sin(rotRad) : 0;
  const tx = (x: number, y: number) => {
    const u = (x - ox) * scaleX;
    const v = (y - oy) * scaleY;
    return `${f(ox + u * cos - v * sin + dx)} ${f(oy + u * sin + v * cos + dy)}`;
  };

  let out = "";
  let p = 0;
  const c = cp.coords;
  for (let i = 0; i < cp.cmds.length; i++) {
    const cmd = cp.cmds[i];
    if (cmd === "Z") {
      out += "Z";
    } else if (cmd === "M" || cmd === "L") {
      out += cmd + tx(c[p], c[p + 1]);
      p += 2;
    } else if (cmd === "C") {
      out += `C${tx(c[p], c[p + 1])} ${tx(c[p + 2], c[p + 3])} ${tx(c[p + 4], c[p + 5])}`;
      p += 6;
    }
  }
  return out;
}

/** Average clamped progress of all 8 pieces (smooth 0..1 envelope for masks & details). */
export function morphPresence(progress: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < progress.length; i++) {
    const v = progress[i];
    sum += v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return sum / progress.length;
}

/** Smoothstep ramp from edge0 to edge1. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
