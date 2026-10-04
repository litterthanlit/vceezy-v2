globalThis.CLEF_DEBUG = 1;
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const m = (await import("../refined.mjs?w=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = m.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
for (const p of [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4]) target.forEach((t, i) => m.transit(p, logo[i], t, i));
