/**
 * BACKUP: Original "Purify" light transition.
 * Clean white wipe sweeps top to bottom with ease-in-out cubic.
 * Saved before replacing with TV turn-off animation.
 */

export function runLightTransitionPurify(applyTheme: (theme: "light") => void): void {
  const vh = window.innerHeight;

  const wash = document.createElement("div");
  const washHeight = vh * 1.6;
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
  const totalTravel = washHeight + vh;
  const totalDuration = sweepDuration + 100;

  function tick(now: number) {
    const elapsed = now - startTime;

    const t = Math.min(1, elapsed / sweepDuration);
    const eased = t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const y = eased * totalTravel;
    wash.style.transform = `translateY(${y}px)`;

    if (!themeSwapped && eased >= 0.4) {
      themeSwapped = true;
      applyTheme("light");
    }

    if (elapsed >= totalDuration) {
      wash.remove();
      return;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
