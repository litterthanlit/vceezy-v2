# Dark Mode Toggle — Pixel-Shatter Theme Transition

## Overview

A theatrical fullscreen pixel-shatter transition that fires when the user toggles between light and dark mode. The effect covers the viewport with a grid of small squares that glitch, strobe, and jitter chaotically before settling into the new theme. Feels like a CRT screen losing signal and locking onto a new frequency.

## Toggle Button

### Location
- Navbar, left of the Connect button
- Currently commented out in `src/components/layout/Navbar.tsx`
- Sun/moon SVG icon

### Hover State
- Persistent subtle glitch loop while hovered
- Low-intensity RGB split or horizontal slice jitter (~20-30% intensity)
- CSS `text-shadow` with offset red/cyan channels, animating on a subtle loop
- Feels like static electricity — charged and ready to corrupt

### Click State
- Icon glitches hard for ~100ms (RGB split, horizontal slice offset)
- This is the "trigger" moment before the fullscreen shatter fires
- Then the pixel-shatter transition begins

## Pixel-Shatter Transition

### Implementation: Approach B — Div Grid (Vanilla DOM)

A pure imperative utility module (`src/lib/theme-transition.ts`) that creates and manages the tile grid overlay. No React components — vanilla DOM manipulation for performance.

### Grid Setup
- **Tile size:** ~30px squares (responsive — calculated from viewport dimensions)
- **Coverage:** Full viewport (`position: fixed; inset: 0; z-index: 99999`)
- **Node count:** ~2,000 tiles on a 1920x1080 screen
- **Creation:** `document.createElement` in a loop, appended to a container on `document.body`
- **Cleanup:** `container.remove()` after transition completes

### Color Palette
| Color | Hex | Usage |
|-------|-----|-------|
| Light BG | `#FCFCFC` | Tile start color (light→dark) or end color (dark→light) |
| Dark BG | `#0c0c0f` | Tile end color (light→dark) or start color (dark→light) |
| Terminal Green | `#85FF89` | Random flash color during strobe (10-15% of tiles) |

### Animation Sequence

**Phase 1: Button Glitch (0-100ms)**
- Toggle icon does a hard RGB split / horizontal slice offset
- Signals the "trigger" before fullscreen chaos

**Phase 2: Tile Spawn (100-200ms)**
- Tiles appear in a randomized chaotic wave (NOT a linear sweep)
- Each tile gets a random spawn delay within a 100ms window
- Initial state: old theme background color, opacity 1

**Phase 3: Strobe & Glitch (200-500ms)**
- Each tile independently:
  - Strobes 2-3 times between old color, new color, and occasionally `#85FF89`
  - Random opacity fluctuation (0.3 → 1.0 → 0.6 → 1.0)
  - Position jitter: random `translate(Xpx, Ypx)` where X,Y ∈ [-3, 3]
  - Rotation jitter: random `rotate(Xdeg)` where X ∈ [-3, 3]
  - Scale jitter: random `scale(X)` where X ∈ [0.95, 1.05]
- Strobe timing is randomized per tile (not synchronized)
- **Theme swap happens at ~300ms** (midpoint, when most tiles are covering the viewport)
  - `document.documentElement.classList.toggle("dark")`
  - `localStorage.setItem("vceezy-theme", newTheme)`

**Phase 4: Settle & Dissolve (500-600ms)**
- Tiles settle to new theme background color
- Jitter stops — tiles snap to grid position
- Tiles fade to opacity 0 over ~100ms
- Container removed from DOM

### Total Duration: ~600ms

### Animation Driver
- Single `requestAnimationFrame` loop
- Each tile has a pre-computed animation schedule (generated at spawn):
  - `spawnDelay: number` — random within [0, 100]ms
  - `strobeCount: 2 | 3` — random
  - `strobeTimes: number[]` — random timestamps for each strobe
  - `jitterX, jitterY: number` — random translate values
  - `jitterRotation: number` — random rotation
  - `jitterScale: number` — random scale
  - `flashGreen: boolean` — 10-15% chance to flash terminal green

### Performance
- Tiles use `will-change: transform, opacity` during animation
- GPU-composited transforms only (translate, rotate, scale, opacity)
- No layout-triggering properties (no width/height changes)
- All tiles removed after 600ms — zero persistent cost
- `pointer-events: none` on container to prevent interaction blocking

### Reduced Motion
- If `prefers-reduced-motion: reduce`, skip the shatter entirely
- Just do an instant theme swap with no overlay

## Files

### New Files
1. **`src/lib/theme-transition.ts`** — the pixel-shatter engine
   - `export function runThemeTransition(toTheme: "light" | "dark"): void`
   - Creates container, spawns tiles, runs rAF loop, swaps theme, cleans up
   - Pure imperative, no React dependency

2. **`src/components/layout/ThemeToggle.tsx`** — the toggle button component
   - Sun/moon icon with hover glitch CSS
   - Click handler: runs button glitch → calls `runThemeTransition()` → updates `useColorScheme` state
   - `"use client"` component

### Modified Files
1. **`src/hooks/useColorScheme.ts`** — expose `setScheme` for external control (the transition engine needs to set the scheme after swapping the class)
2. **`src/components/layout/Navbar.tsx`** — replace commented-out toggle with `<ThemeToggle />`
3. **`src/app/globals.css`** — add hover glitch keyframes for the toggle button

## Edge Cases
- **Rapid clicking:** Debounce the toggle. If a transition is in progress, ignore clicks.
- **Page navigation during transition:** Container is fixed-position, unaffected by routing.
- **Mobile:** Same effect but larger tiles (~40px) for fewer DOM nodes on lower-powered devices.
- **SSR:** `theme-transition.ts` checks `typeof window !== "undefined"` before running.
