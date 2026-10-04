#!/usr/bin/env node
// Run scrub for several fx overrides and stack them:
//   node variants.mjs --root . --name v1 --seq cassette --end 2000 --from 550 --to 1050 --every 2 --cell 140 \
//     'mirror={}' 'rot={"mode":1}' ...
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const RUNS = join(here, "../runs");
const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const root = opt("root", process.cwd());
const name = opt("name", "cmp");
const seq = opt("seq", "cassette");
const end = opt("end", "2200");
const step = opt("step", "25");
const width = opt("width", "640");
const theme = opt("theme", "light");
const variants = args.filter((a, i) => /^[\w.-]+=/.test(a) && !args[i - 1]?.startsWith("--"));
const pairs = [];
for (const v of variants) {
  const at = v.indexOf("=");
  const label = v.slice(0, at);
  const fx = v.slice(at + 1);
  const out = join(RUNS, `${name}-${label}`);
  execFileSync("node", [join(here, "scrub.mjs"), "--root", root, "--out", out, "--seq", seq, "--end", end, "--step", step, "--width", width, "--theme", theme, "--patch", fx, "--no-build", "--to", "0"], { stdio: ["ignore", "ignore", "inherit"] });
  pairs.push(`${label}=${out}`);
}
const sheet = join(RUNS, `${name}.png`);
execFileSync("node", [join(here, "compare.mjs"), "--out", sheet, "--from", opt("from", "0"), "--to", opt("to", "99999"), "--every", opt("every", "1"), "--cell", opt("cell", "140"), "--theme", theme, ...pairs], { stdio: "inherit" });
