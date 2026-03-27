/**
 * BACKUP: Original "Corruption" dark transition.
 * Black squares blink/glitch, growing larger, engulfing the screen.
 * Saved before replacing with Matrix rain transition.
 */

export function runDarkTransitionCorruption(applyTheme: (theme: "dark") => void): void {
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

  function rand(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  function randInt(min: number, max: number): number {
    return Math.floor(rand(min, max + 1));
  }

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

  const backdrop = document.createElement("div");
  backdrop.style.cssText =
    "position:absolute;inset:0;background:#0c0c0f;opacity:0;will-change:opacity";
  container.appendChild(backdrop);

  let themeSwapped = false;
  const startTime = performance.now();

  function tick(now: number) {
    const elapsed = now - startTime;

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

      if (g.hasAppeared && g.firstBlinkTime > 0) {
        const scaleAge = elapsed - g.firstBlinkTime;
        const scaleProgress = Math.min(1, scaleAge / 40);
        g.el.style.transform = `scale(${0.8 + 0.2 * scaleProgress})`;
      }
    }

    if (elapsed >= 1050 && elapsed < 1300) {
      backdrop.style.opacity = String(Math.min(1, (elapsed - 1050) / 250));
    } else if (elapsed >= 1300) {
      backdrop.style.opacity = "1";
    }

    if (!themeSwapped && elapsed >= 1400) {
      themeSwapped = true;
      applyTheme("dark");
    }

    if (elapsed >= 1550) {
      const dissolveProgress = Math.min(1, (elapsed - 1550) / 600);
      const eased = 1 - Math.pow(1 - dissolveProgress, 2);
      const opacity = String(Math.max(0, 1 - eased));
      backdrop.style.opacity = opacity;
      for (const g of glitches) {
        g.el.style.opacity = opacity;
      }
    }

    if (elapsed >= 2250) {
      container.remove();
      return;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
