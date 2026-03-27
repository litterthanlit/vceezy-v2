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
  const totalDuration = 1400;

  function tick(now: number) {
    const elapsed = now - startTime;

    // One fast clean wave — sweep and done
    const buildUp = Math.min(1, elapsed / 500);
    const fadeOut = elapsed > 800 ? Math.max(0, 1 - (elapsed - 800) / 400) : 1;

    // After theme swap, fade canvas out quickly instead of darkening more
    if (elapsed > 700) {
      const canvasOpacity = Math.max(0, 1 - (elapsed - 700) / 500);
      canvas.style.opacity = String(canvasOpacity);
    }

    const bgAlpha = elapsed < 500 ? 0.06 + buildUp * 0.12 : 0.12;
    ctx.fillStyle = `rgba(5, 10, 5, ${bgAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = `${fontSize}px monospace`;

    // Fast steady speed
    const speed = 1.2 + buildUp * 0.5;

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
    if (!themeSwapped && elapsed >= 600) {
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
// DARK → LIGHT: CRT turn-off — screen collapses to line, line to dot, fade
// ─────────────────────────────────────────────────────────────────────────────

function runLightTransition(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;inset:0;z-index:99999;pointer-events:none;display:flex;align-items:center;justify-content:center";
  document.body.appendChild(container);

  // Full screen overlay that will collapse
  const screen = document.createElement("div");
  screen.style.cssText = [
    "position:absolute",
    "inset:0",
    "background:#FCFCFC",
    "will-change:transform,opacity",
  ].join(";");
  container.appendChild(screen);

  // The bright green scan line that appears after collapse
  const line = document.createElement("div");
  line.style.cssText = [
    "position:absolute",
    "left:0",
    "right:0",
    "top:50%",
    "height:2px",
    "transform:translateY(-50%)",
    "background:linear-gradient(90deg, transparent 0%, #ffffff 15%, #ffffff 85%, transparent 100%)",
    "box-shadow:0 0 20px 4px rgba(255,255,255,0.5), 0 0 60px 10px rgba(255,255,255,0.2)",
    "opacity:0",
    "will-change:opacity,transform",
  ].join(";");
  container.appendChild(line);

  // Bright dot at center for final stage
  const dot = document.createElement("div");
  dot.style.cssText = [
    "position:absolute",
    "left:50%",
    "top:50%",
    "width:6px",
    "height:6px",
    "transform:translate(-50%,-50%)",
    "background:#ffffff",
    "border-radius:50%",
    "box-shadow:0 0 15px 5px rgba(255,255,255,0.6), 0 0 40px 10px rgba(255,255,255,0.2)",
    "opacity:0",
    "will-change:opacity",
  ].join(";");
  container.appendChild(dot);

  let themeSwapped = false;
  const startTime = performance.now();

  // Timeline:
  // 0-400ms:     Screen collapses vertically to a line
  // 400-600ms:   Hold on the line
  // 500ms:       Swap theme (hidden behind overlay)
  // 600-900ms:   Line shrinks to a dot
  // 900-1300ms:  Dot glows and fades out
  // 1300ms:      Clean up

  function tick(now: number) {
    const elapsed = now - startTime;

    // Phase 1: Collapse screen to horizontal line
    if (elapsed < 400) {
      const t = elapsed / 400;
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      const scaleY = Math.max(0.003, 1 - eased);
      screen.style.transform = `scaleY(${scaleY})`;
      screen.style.transformOrigin = "center";
    } else {
      screen.style.transform = "scaleY(0)";
    }

    // Phase 2: Show the scan line
    if (elapsed >= 350 && elapsed < 900) {
      line.style.opacity = "1";
    }

    // Swap theme while line is visible
    if (!themeSwapped && elapsed >= 500) {
      themeSwapped = true;
      applyTheme("light");
    }

    // Phase 3: Line shrinks to dot
    if (elapsed >= 600 && elapsed < 900) {
      const t = (elapsed - 600) / 300;
      const eased = t * t; // ease-in
      const scaleX = Math.max(0, 1 - eased);
      line.style.transform = `translateY(-50%) scaleX(${scaleX})`;
      line.style.opacity = String(Math.max(0, 1 - t));
    } else if (elapsed >= 900) {
      line.style.opacity = "0";
    }

    // Phase 4: Dot appears and fades
    if (elapsed >= 800 && elapsed < 1300) {
      const t = (elapsed - 800) / 500;
      dot.style.opacity = String(Math.max(0, 1 - t));
    }

    if (elapsed >= 1300) {
      container.remove();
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
