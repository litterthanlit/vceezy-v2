/**
 * Theme transitions.
 *
 * Light → Dark: Black squares blink/glitch, growing larger, engulfing the screen.
 * Dark → Light: Clean white wipe sweeps top to bottom with spring easing.
 */

const STORAGE_KEY = "vceezy-theme";

let running = false;
let onThemeSwap: ((theme: "light" | "dark") => void) | null = null;

export function setThemeSwapCallback(cb: (theme: "light" | "dark") => void) {
  onThemeSwap = cb;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

export function runThemeTransition(
  toTheme: "light" | "dark",
  _originX?: number,
  _originY?: number
): void {
  if (typeof window === "undefined") return;
  if (running) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme(toTheme);
    return;
  }

  running = true;

  // Safety: force-reset running flag after 2s no matter what
  setTimeout(() => { running = false; }, 2000);

  if (toTheme === "dark") {
    runDarkTransition();
  } else {
    runLightTransition();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LIGHT → DARK: Matrix rain — green characters cascade down the screen
// ─────────────────────────────────────────────────────────────────────────────

const MATRIX_CHARS = "01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンVCEEZY";

function runDarkTransition(): void {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;z-index:99999;pointer-events:none";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d")!;
  if (!ctx) {
    applyTheme("dark");
    canvas.remove();
    running = false;
    return;
  }

  const fontSize = 14;
  const columns = Math.floor(canvas.width / fontSize);
  // One clean wave — all drops start near the top with slight stagger
  const drops: number[] = new Array(columns).fill(0).map(() => rand(-20, 5));

  let themeSwapped = false;
  const startTime = performance.now();
  const totalDuration = 3200;

  function tick(now: number) {
    const elapsed = now - startTime;

    // Phase 1 (0-1200ms): single wave sweeps down, screen darkens
    // Phase 2 (1200ms): swap theme
    // Phase 3 (1800-3200ms): rain fades out, dark theme revealed

    const buildUp = Math.min(1, elapsed / 1200);
    const fadeOut = elapsed > 2000 ? Math.max(0, 1 - (elapsed - 2000) / 1200) : 1;

    // Darken background progressively
    const bgAlpha = elapsed < 1200 ? 0.05 + buildUp * 0.13 : 0.15;
    ctx.fillStyle = `rgba(5, 10, 5, ${bgAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = `${fontSize}px monospace`;

    // Steady speed — one clean sweep
    const speed = 0.6 + buildUp * 0.4;

    for (let i = 0; i < drops.length; i++) {
      // Skip if already past the screen — no recycling
      if (drops[i] * fontSize > canvas.height + 50) continue;

      const char = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
      const brightness = 0.3 + Math.random() * 0.7;
      const g = Math.floor(200 + Math.random() * 55);
      ctx.fillStyle = `rgba(${Math.floor(g * 0.3)}, ${g}, ${Math.floor(g * 0.35)}, ${brightness * fadeOut})`;
      ctx.fillText(char, i * fontSize, drops[i] * fontSize);

      // Head character — brighter white-green
      if (Math.random() > 0.92) {
        ctx.fillStyle = `rgba(200, 255, 200, ${fadeOut})`;
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);
      }

      drops[i] += speed;
    }

    // Swap theme as wave passes mid-screen
    if (!themeSwapped && elapsed >= 1200) {
      themeSwapped = true;
      applyTheme("dark");
    }

    if (elapsed >= totalDuration) {
      canvas.remove();
      running = false;
      return;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// ─────────────────────────────────────────────────────────────────────────────
// DARK → LIGHT: Clean white wipe — top to bottom, spring eased
// ─────────────────────────────────────────────────────────────────────────────

function runLightTransition(): void {
  const vh = window.innerHeight;

  // Soft light wash — tall gradient that slides down
  const wash = document.createElement("div");
  const washHeight = vh * 1.6; // taller than viewport for smooth entry/exit
  wash.style.cssText = [
    "position:fixed",
    "left:0",
    "right:0",
    `top:${-washHeight}px`,
    "width:100%",
    `height:${washHeight}px`,
    "z-index:99999",
    "pointer-events:none",
    "background:linear-gradient(to bottom, transparent 0%, #FCFCFC 25%, #FCFCFC 75%, transparent 100%)",
    "will-change:transform",
  ].join(";");
  document.body.appendChild(wash);

  let themeSwapped = false;
  const startTime = performance.now();
  const sweepDuration = 700;
  // Total travel: from -washHeight to +vh (wash passes through entirely)
  const totalTravel = washHeight + vh;
  const totalDuration = sweepDuration + 100; // small buffer

  function tick(now: number) {
    const elapsed = now - startTime;

    // Slide the wash down — ease-in-out cubic for natural feel
    const t = Math.min(1, elapsed / sweepDuration);
    const eased = t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const y = eased * totalTravel;
    wash.style.transform = `translateY(${y}px)`;

    // Swap theme when the solid center of the wash covers the viewport
    if (!themeSwapped && eased >= 0.4) {
      themeSwapped = true;
      applyTheme("light");
    }

    if (elapsed >= totalDuration) {
      wash.remove();
      running = false;
      return;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// ─────────────────────────────────────────────────────────────────────────────

function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore
  }
  onThemeSwap?.(theme);
}
