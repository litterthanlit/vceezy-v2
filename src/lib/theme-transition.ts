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

  // Waves: each wave spawns N squares. Early waves are slow and gradual,
  // late waves fire rapidly. Fibonacci-like escalation.
  //                count:  1  2  3  5  8  14  20  30  44
  //                 size: tiny → medium → large (overlapping)
  const waves = [
    { count: 1,  sizeMin: 4,  sizeMax: 8,   settled: false, blinkCount: [4, 5] as [number, number] },
    { count: 2,  sizeMin: 4,  sizeMax: 10,  settled: false, blinkCount: [3, 5] as [number, number] },
    { count: 3,  sizeMin: 6,  sizeMax: 14,  settled: false, blinkCount: [3, 4] as [number, number] },
    { count: 5,  sizeMin: 8,  sizeMax: 18,  settled: false, blinkCount: [3, 4] as [number, number] },
    { count: 8,  sizeMin: 10, sizeMax: 25,  settled: false, blinkCount: [2, 4] as [number, number] },
    { count: 14, sizeMin: 15, sizeMax: 40,  settled: true,  blinkCount: [2, 3] as [number, number] },
    { count: 20, sizeMin: 25, sizeMax: 60,  settled: true,  blinkCount: [1, 3] as [number, number] },
    { count: 30, sizeMin: 40, sizeMax: 100, settled: true,  blinkCount: [1, 2] as [number, number] },
    { count: 44, sizeMin: 60, sizeMax: 160, settled: true,  blinkCount: [1, 2] as [number, number] },
  ];

  // First 8 waves spread across 0-900ms (gradual)
  // Last wave compressed into 900-1200ms (explosive)
  const waveTimes = [0, 120, 260, 400, 530, 660, 780, 900, 1000];

  for (let w = 0; w < waves.length; w++) {
    const wave = waves[w];
    const waveStart = waveTimes[w];
    const waveEnd = w < waves.length - 1 ? waveTimes[w + 1] : waveStart + 200;
    const isMobile = vw <= 768;
    const count = isMobile ? Math.ceil(wave.count * 0.6) : wave.count;

    for (let i = 0; i < count; i++) {
      const size = randInt(wave.sizeMin, wave.sizeMax);
      const birthTime = rand(waveStart, waveEnd) + rand(-10, 10);

      const blinkCount = randInt(wave.blinkCount[0], wave.blinkCount[1]);
      const blinkInterval = wave.settled ? rand(20, 30) : rand(35, 45);
      const blinkPattern: number[] = [];
      for (let b = 0; b < blinkCount; b++) {
        blinkPattern.push(Math.max(0, birthTime) + rand(b * blinkInterval, b * blinkInterval + blinkInterval * 0.7));
      }

      const el = createSquare(size, randInt(0, vw - size), randInt(0, vh - size));
      container.appendChild(el);
      glitches.push({ el, birthTime: Math.max(0, birthTime), blinkPattern, settled: wave.settled, firstBlinkTime: -1, hasAppeared: false });
    }
  }

  // Backdrop for full coverage
  const backdrop = document.createElement("div");
  backdrop.style.cssText =
    "position:absolute;inset:0;background:#0c0c0f;opacity:0;will-change:opacity";
  container.appendChild(backdrop);

  let themeSwapped = false;
  const startTime = performance.now();

  function tick(now: number) {
    const elapsed = now - startTime;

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

    // Backdrop — fade in to fully cover
    if (elapsed >= 1050 && elapsed < 1300) {
      backdrop.style.opacity = String(Math.min(1, (elapsed - 1050) / 250));
    } else if (elapsed >= 1300) {
      backdrop.style.opacity = "1";
    }

    // Theme swap — while fully covered, give the eye a moment
    if (!themeSwapped && elapsed >= 1400) {
      themeSwapped = true;
      applyTheme("dark");
    }

    // Dissolve — slow, smooth fade out after theme has settled
    if (elapsed >= 1550) {
      const dissolveProgress = Math.min(1, (elapsed - 1550) / 600);
      // Ease-out: fast at start, slow at end for smooth reveal
      const eased = 1 - Math.pow(1 - dissolveProgress, 2);
      const opacity = String(Math.max(0, 1 - eased));
      backdrop.style.opacity = opacity;
      for (const g of glitches) {
        g.el.style.opacity = opacity;
      }
    }

    if (elapsed >= 2250) {
      container.remove();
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
