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
// LIGHT → DARK: Signal corruption — black squares blink and engulf
// ─────────────────────────────────────────────────────────────────────────────

function runDarkTransition(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;inset:0;z-index:99999;pointer-events:none;overflow:hidden";
  document.body.appendChild(container);

  interface Glitch {
    el: HTMLDivElement;
    birthTime: number;
    blinkPattern: number[];
    settled: boolean;
    firstBlinkTime: number;
    hasAppeared: boolean;
  }

  const glitches: Glitch[] = [];

  function createSquare(size: number, x: number, y: number): HTMLDivElement {
    const el = document.createElement("div");
    el.style.cssText = [
      "position:absolute",
      `left:${x}px`,
      `top:${y}px`,
      `width:${size}px`,
      `height:${size}px`,
      "background:#0c0c0f",
      "opacity:0",
      "transform:scale(0.8)",
      "will-change:opacity,transform",
    ].join(";");
    return el;
  }

  // Phase 1: small flickery squares
  const p1 = vw <= 768 ? 30 : 50;
  for (let i = 0; i < p1; i++) {
    const size = randInt(8, 20);
    const birthTime = rand(0, 280);
    const blinkCount = randInt(3, 5);
    const blinkPattern: number[] = [];
    for (let b = 0; b < blinkCount; b++) {
      blinkPattern.push(birthTime + rand(b * 40, b * 40 + 30));
    }
    const el = createSquare(size, randInt(0, vw - size), randInt(0, vh - size));
    container.appendChild(el);
    glitches.push({ el, birthTime, blinkPattern, settled: false, firstBlinkTime: -1, hasAppeared: false });
  }

  // Phase 2: medium squares, some settle
  const p2 = vw <= 768 ? 60 : 100;
  for (let i = 0; i < p2; i++) {
    const size = randInt(15, 45);
    const birthTime = rand(200, 550);
    const blinkCount = randInt(2, 4);
    const blinkPattern: number[] = [];
    for (let b = 0; b < blinkCount; b++) {
      blinkPattern.push(birthTime + rand(b * 35, b * 35 + 25));
    }
    const el = createSquare(size, randInt(0, vw - size), randInt(0, vh - size));
    container.appendChild(el);
    glitches.push({ el, birthTime, blinkPattern, settled: birthTime > 350, firstBlinkTime: -1, hasAppeared: false });
  }

  // Phase 3: large squares fill gaps
  const p3 = vw <= 768 ? 40 : 80;
  for (let i = 0; i < p3; i++) {
    const size = randInt(40, 100);
    const birthTime = rand(400, 650);
    const blinkCount = randInt(1, 3);
    const blinkPattern: number[] = [];
    for (let b = 0; b < blinkCount; b++) {
      blinkPattern.push(birthTime + rand(b * 30, b * 30 + 20));
    }
    const el = createSquare(size, randInt(0, vw - size), randInt(0, vh - size));
    container.appendChild(el);
    glitches.push({ el, birthTime, blinkPattern, settled: true, firstBlinkTime: -1, hasAppeared: false });
  }

  // Backdrop for full coverage
  const backdrop = document.createElement("div");
  backdrop.style.cssText =
    "position:absolute;inset:0;background:#0c0c0f;opacity:0;will-change:opacity";
  container.appendChild(backdrop);

  // Afterglow
  const afterglow = document.createElement("div");
  afterglow.style.cssText =
    "position:fixed;inset:0;z-index:99998;pointer-events:none;background:#85FF89;opacity:0;will-change:opacity";

  // Screen shake
  const body = document.body;
  const originalTransform = body.style.transform;

  let themeSwapped = false;
  const startTime = performance.now();

  function tick(now: number) {
    const elapsed = now - startTime;

    // Screen shake (100-700ms)
    if (elapsed >= 100 && elapsed < 700) {
      const intensity = elapsed < 400 ? 2 : 3;
      const sx = (Math.random() - 0.5) * intensity;
      const sy = (Math.random() - 0.5) * intensity;
      body.style.transform = `translate(${sx}px, ${sy}px)`;
    } else if (elapsed >= 700) {
      body.style.transform = originalTransform;
    }

    // Animate squares
    for (const g of glitches) {
      if (elapsed < g.birthTime) continue;

      const age = elapsed - g.birthTime;
      const lastBlink = g.blinkPattern[g.blinkPattern.length - 1] - g.birthTime;

      if (age <= lastBlink + 30) {
        let toggles = 0;
        for (const bt of g.blinkPattern) {
          if (elapsed >= bt) toggles++;
        }
        const visible = toggles % 2 === 1;
        g.el.style.opacity = visible ? "1" : "0";
        if (visible && !g.hasAppeared) {
          g.hasAppeared = true;
          g.firstBlinkTime = elapsed;
        }
      } else {
        g.el.style.opacity = g.settled ? "1" : "0";
        if (g.settled && !g.hasAppeared) {
          g.hasAppeared = true;
          g.firstBlinkTime = elapsed;
        }
      }

      // Scale punch
      if (g.hasAppeared && g.firstBlinkTime > 0) {
        const scaleAge = elapsed - g.firstBlinkTime;
        const scaleProgress = Math.min(1, scaleAge / 40);
        g.el.style.transform = `scale(${0.8 + 0.2 * scaleProgress})`;
      }
    }

    // Backdrop
    if (elapsed >= 550 && elapsed < 700) {
      backdrop.style.opacity = String(Math.min(1, (elapsed - 550) / 150));
    } else if (elapsed >= 700) {
      backdrop.style.opacity = "1";
    }

    // Theme swap
    if (!themeSwapped && elapsed >= 700) {
      themeSwapped = true;
      applyTheme("dark");
      document.body.appendChild(afterglow);
      afterglow.style.opacity = "0.04";
    }

    // Afterglow fade
    if (themeSwapped && elapsed >= 700 && elapsed < 1200) {
      afterglow.style.opacity = String(Math.max(0, 0.04 * (1 - (elapsed - 700) / 500)));
    }

    // Dissolve
    if (elapsed >= 750) {
      const dissolveProgress = Math.min(1, (elapsed - 750) / 350);
      const opacity = String(Math.max(0, 1 - dissolveProgress));
      backdrop.style.opacity = opacity;
      for (const g of glitches) {
        g.el.style.opacity = opacity;
      }
    }

    if (elapsed >= 1200) {
      container.remove();
      afterglow.remove();
      body.style.transform = originalTransform;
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
