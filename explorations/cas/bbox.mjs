// node bbox.mjs <frames dir> <from> <to> [step] — print trimmed ink bbox per frame
import { execFileSync } from "node:child_process";
const [dir, from, to, step = 1] = process.argv.slice(2);
const rows = [];
for (let i = Number(from); i <= Number(to); i += Number(step)) {
  const f = `${dir}/f${String(i).padStart(4, "0")}.png`;
  const r = execFileSync("convert", [f, "-colorspace", "gray", "-threshold", "50%", "-negate", "-trim", "-format", "%w %h", "info:"]).toString();
  rows.push(`${i}:${r.replace(" ", "x")}`);
}
console.log(rows.join("  "));
