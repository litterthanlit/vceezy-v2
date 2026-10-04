// node reshoot.mjs <outDir> - re-captures the renderer's single-image PNGs with a window tall enough
// for headless Chrome's viewport loss, then crops (the renderer's 420x80 navbar strip comes out blank).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const out = resolve(process.argv[2]);
const nPoses = existsSync(join(out, "poses.html")) ? (readFileSync(join(out, "poses.html"), "utf8").match(/class="cell"/g) || []).length : 0;
const sizes = { still: [760, 370], "still-90": [470, 160], transit: [1240, 150], dark: [440, 220] };
if (nPoses) sizes.poses = [Math.max(400, nPoses * 252 + 32), 170];
for (const [name, [w, h]] of Object.entries(sizes)) {
  const html = join(out, `${name}.html`);
  if (!existsSync(html)) continue;
  const tmp = join(out, `${name}.tall.png`);
  execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${tmp}`, `--window-size=${w},${h + 200}`, `file://${html}`], { stdio: "ignore" });
  await sharp(tmp).extract({ left: 0, top: 0, width: w, height: h }).toFile(join(out, `${name}.png`));
  execFileSync("rm", [tmp]);
}
console.log("reshot", out);
