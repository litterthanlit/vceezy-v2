import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
import { logoPaths } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CH = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const ds = logoPaths();
const html = `<!doctype html><body style="margin:0;background:#fff;display:flex;gap:10px"><svg width="400" height="400" viewBox="330 40 140 140">${ds.map(d=>`<path d="${d}" fill="#1a1a1a"/>`).join("")}</svg><svg width="400" height="400" viewBox="20 160 300 300">${ds.map(d=>`<path d="${d}" fill="#1a1a1a"/>`).join("")}</svg>`;
writeFileSync("/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts/03-clef/r/logotip.html", html);
execFileSync(CH, ["--headless","--no-sandbox","--disable-gpu","--hide-scrollbars","--screenshot=/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts/03-clef/r/logotip.png","--window-size=820,400","file:///tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts/03-clef/r/logotip.html"],{stdio:"ignore"});
