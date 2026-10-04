// node crop.mjs <run dir> <fromMs> <toMs> <out.png> [w=300] [h=300] [cols=6] [stepMs=40]
import { execFileSync } from "node:child_process";
import { readdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
const [, , dirArg, from, to, out, w = 300, h = 300, cols = 6, step = 40] = process.argv;
const dir = resolve(dirArg);
const frames = readdirSync(join(dir, "frames")).sort();
const tmp = mkdtempSync(join(resolve(out, ".."), "crop-"));
const files = [];
frames.forEach((f, i) => {
  const t = i * Number(step);
  if (t < Number(from) || t > Number(to)) return;
  const size = execFileSync("identify", ["-format", "%w %h", join(dir, "frames", f)]).toString().split(" ").map(Number);
  const x = Math.round(size[0] / 2 - w / 2);
  const y = Math.round(size[1] / 2 - h / 2);
  const o = join(tmp, `c${String(i).padStart(4, "0")}.png`);
  execFileSync("convert", [join(dir, "frames", f), "-crop", `${w}x${h}+${x}+${y}`, "+repage", "-gravity", "south", "-background", "white", "-splice", "0x16", "-annotate", "+0+2", `${(t / 1000).toFixed(2)}s`, o]);
  files.push(o);
});
execFileSync("montage", [...files, "-tile", `${cols}x`, "-geometry", "+2+2", resolve(out)]);
rmSync(tmp, { recursive: true, force: true });
console.log(resolve(out), files.length);
