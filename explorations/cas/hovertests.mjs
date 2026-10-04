// Run hover-interruption recordings in parallel and check each ends on the exact logo.
import { spawn, execFileSync } from "node:child_process";
const ROOT = "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf";
const R = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/runs";
const DET = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/cas/det.mjs";
const prefix = process.argv[2] ?? "hv";
const tests = [
  { name: "entry", duration: 1700, events: "out@250" },
  { name: "wind", duration: 2000, events: "out@560" },
  { name: "play", duration: 3000, events: "out@1800" },
  { name: "stop", duration: 4400, events: "out@3100" },
  { name: "bloom", duration: 4800, events: "out@3600" },
  { name: "reenter", duration: 6400, events: "out@1500,in@1750,out@4300" },
];
const run = (t) =>
  new Promise((resolve) => {
    const p = spawn("node", [DET, "--root", ROOT, "--out", `${R}/${prefix}-${t.name}`, "--duration", String(t.duration), "--events", t.events, "--no-build", "--sheet-every", "2"], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", () => resolve(out));
  });
const results = await Promise.all(tests.map(run));
// reference: exact logo at rest = first frame of the 'entry' run before hover? use a fresh static render instead
for (const [i, t] of tests.entries()) {
  const dir = `${R}/${prefix}-${t.name}/frames`;
  const frames = execFileSync("ls", [dir]).toString().trim().split("\n");
  const last = `${dir}/${frames[frames.length - 1]}`;
  let ae = "?";
  try {
    execFileSync("compare", ["-metric", "AE", last, `${R}/logo-ref.png`, "null:"], { stdio: ["ignore", "ignore", "pipe"] });
    ae = "0";
  } catch (e) {
    ae = e.stderr?.toString().trim();
  }
  const errs = /errors: (.*)/.exec(results[i])?.[1] ?? results[i].slice(-300);
  const exact = /exactLogoAtEnd: (.*)/.exec(results[i])?.[1];
  console.log(`${t.name.padEnd(8)} errors: ${errs}  exactLogoAtEnd: ${exact}  lastFrameDiffPx: ${ae}`);
}
