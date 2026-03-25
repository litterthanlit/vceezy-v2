# Terminal Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the entire VCEEZY app from generic marketing pages to a retro-futuristic terminal interface with a boot sequence portal, full-screen music player, and system-adjusted light/dark theming.

**Architecture:** Route groups separate the portal (no chrome) from the app (nav + player bar). All UI uses terminal primitives (bordered panels, monospace text, no glassmorphism). Theme via CSS custom properties in Tailwind 4 `@theme inline` with `prefers-color-scheme` media queries.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS 4, framer-motion (use `import { motion } from "framer-motion"` — matches existing codebase), Howler.js, clsx + tailwind-merge

**Icons:** Use text/Unicode symbols for the terminal aesthetic (`▶`, `▮▮`, `⟨⟨`, `⟩⟩`, `›`, `→`). `lucide-react` is installed and available for hamburger menu icon or wallet icon if needed, but prefer text-based symbols where possible.

**Spec:** `docs/superpowers/specs/2026-03-25-vceezy-terminal-redesign.md`

---

### Task 1: Install Dependencies & Create Utility

**Files:**
- Modify: `package.json`
- Create: `src/lib/cn.ts`

- [ ] **Step 1: Install clsx and tailwind-merge**

```bash
npm install clsx tailwind-merge
```

- [ ] **Step 2: Create cn utility**

Create `src/lib/cn.ts`:
```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 3: Verify build**

```bash
npm run build
```
Expected: PASS (no changes to components yet)

- [ ] **Step 4: Commit**

```bash
git add src/lib/cn.ts package.json package-lock.json
git commit -m "chore: add clsx + tailwind-merge, create cn utility"
```

---

### Task 2: New Design System (globals.css + fonts)

**Files:**
- Rewrite: `src/app/globals.css`
- Modify: `src/app/layout.tsx` (fonts only)

- [ ] **Step 1: Rewrite globals.css with terminal theme tokens**

Rewrite `src/app/globals.css` with:
- `@import "tailwindcss";`
- `@theme inline {}` block registering all design tokens:
  - Colors: `--color-bg`, `--color-surface`, `--color-accent`, `--color-text-primary`, `--color-text-secondary`, `--color-text-muted`, `--color-border`, `--color-border-active`, `--color-error`
  - Fonts: `--font-display: var(--font-press-start)`, `--font-heading: var(--font-vt323)`, `--font-body: var(--font-jetbrains)`
  - Animations: `--animate-blink` (step-end cursor blink)
  - z-index: `--z-overlay: 10`, `--z-content: 20`, `--z-nav: 30`, `--z-player: 40`, `--z-popover: 50`
- Light mode `:root` defaults with dark green palette (`#2b6940` accent, `#f4f1ec` bg, `#1a1a1a` text-primary, `#3d7a52` text-secondary)
- `@media (prefers-color-scheme: dark)` overrides with bright green palette (`#85FF89` accent, `#0c0c0f` bg)
- CRT scan lines pseudo-element on `body::before` (dark mode only via `.dark` class or media query, `z-index: var(--z-overlay)`)
- Soft vignette on `body::after` (dark mode only)
- Custom scrollbar (thin, accent-tinted)
- `html { scroll-behavior: smooth; color-scheme: light dark; }`
- `body { font-family: var(--font-body); background: var(--color-bg); color: var(--color-text-primary); }`
- Inside `@theme inline {}`: register `--animate-blink: blink 1.4s step-end infinite;` and `@keyframes blink { 0%,100%{opacity:1}50%{opacity:0} }`
- Outside `@theme inline {}`: `.blink { animation: var(--animate-blink); }` as a regular CSS rule
- Add `@media (prefers-reduced-motion: reduce) { .blink, [class*="animate-"] { animation: none !important; } }` outside `@theme inline`
- Add base typography rules: `h1,h2,h3,h4,h5,h6 { text-wrap: balance; }` and `p { text-wrap: pretty; }`

- [ ] **Step 2: Update layout.tsx fonts**

Replace Syne + Manrope with Press_Start_2P, VT323, JetBrains_Mono from `next/font/google`. Apply CSS variables `--font-press-start`, `--font-vt323`, `--font-jetbrains` to html element. Remove Navbar, Footer, PlayerProvider, PlayerBar, WalletProvider imports — root layout should only set fonts and render `{children}`. Providers and chrome move to route group layouts in Task 5.

```tsx
import type { Metadata } from "next";
import { Press_Start_2P, VT323, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const pressStart = Press_Start_2P({ variable: "--font-press-start", subsets: ["latin"], weight: "400", display: "swap" });
const vt323 = VT323({ variable: "--font-vt323", subsets: ["latin"], weight: "400", display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["300","400","500","700"], display: "swap" });

export const metadata: Metadata = {
  title: "VCEEZY — Own the Music",
  description: "A new form of music. Alive, evolving, and connected. Own music NFTs on the Hedera network.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pressStart.variable} ${vt323.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Skip build verification**

Build will fail at this stage — many existing components reference removed CSS tokens, deleted font variables, and old imports. This is expected. Do not attempt to build. The layout.tsx and globals.css files will be validated when the build passes after Task 3.

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx
git commit -m "feat: terminal design system — new color tokens, fonts, CRT effects"
```

---

### Task 3: Delete Old Components & Prune Types

**Files:**
- Delete: `src/components/ui/GlassCard.tsx`, `src/components/ui/GlowButton.tsx`, `src/components/ui/NeonText.tsx`
- Delete: `src/components/landing/Hero.tsx`, `src/components/landing/About.tsx`, `src/components/landing/Features.tsx`, `src/components/landing/CTA.tsx`
- Delete: `src/components/player/MusicPlayer.tsx`
- Delete: `src/components/layout/Footer.tsx`
- Modify: `src/lib/types.ts` (remove dead UI types)
- Modify: `src/app/page.tsx` (temporary placeholder)

- [ ] **Step 1: Delete old component files**

```bash
rm src/components/ui/GlassCard.tsx src/components/ui/GlowButton.tsx src/components/ui/NeonText.tsx
rm -r src/components/landing
rm src/components/player/MusicPlayer.tsx
rm src/components/layout/Footer.tsx
```

- [ ] **Step 2: Prune dead UI types from types.ts**

Remove these type exports from `src/lib/types.ts`:
- `GlowColor`
- `ButtonVariant`
- `ButtonSize`
- `NeonTextVariant`
- `HeadingTag`

Keep: `Track`, `NFTMetadata`, `MusicNFT`, `WalletState`.

- [ ] **Step 3: Replace ALL pages with temporary placeholders**

Replace `src/app/page.tsx`:
```tsx
export default function Home() {
  return <div className="flex items-center justify-center min-h-dvh">VCEEZY — rebuilding</div>;
}
```

Replace `src/app/collection/page.tsx`:
```tsx
export default function CollectionPage() {
  return <div className="flex items-center justify-center min-h-dvh">Collection — rebuilding</div>;
}
```

Replace `src/app/nft/[id]/page.tsx`:
```tsx
"use client";
export default function NFTDetailPage() {
  return <div className="flex items-center justify-center min-h-dvh">NFT Detail — rebuilding</div>;
}
```

This ensures the build can pass from Task 4 onward (no broken imports in route pages).

- [ ] **Step 4: Verify build compiles**

```bash
npm run build 2>&1 | tail -15
```
Expected: PASS. All route pages are now simple placeholders with no imports of deleted components. Navbar and PlayerBar may still have broken imports from layout.tsx — if so, temporarily comment out the imports in `src/app/layout.tsx` and render just `{children}`. These will be properly fixed in Task 5.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove old glassmorphism components, landing sections, dead UI types"
```

---

### Task 4: Terminal Primitives

**Files:**
- Create: `src/components/ui/TerminalPanel.tsx`
- Create: `src/components/ui/TerminalButton.tsx`
- Create: `src/components/ui/TerminalBadge.tsx`
- Create: `src/components/ui/StatusText.tsx`

- [ ] **Step 1: Create TerminalPanel**

`src/components/ui/TerminalPanel.tsx`:
- Props: `header?: string`, `className?: string`, `children`, `as?: "div" | "section"`
- Renders a `div`/`section` with border (`border border-border`), optional header label row (uppercase, text-muted, small, with `›` prefix), children below
- Uses `cn` for class merging
- No motion, no glow — pure CSS

- [ ] **Step 2: Create TerminalButton**

`src/components/ui/TerminalButton.tsx`:
- Props: `variant?: "default" | "accent"`, `size?: "sm" | "md"`, `className?`, `children`, standard button props
- When `href` is provided, render as Next.js `<Link>` for internal navigation (import from `next/link`)
- When no `href`, render as `<button>`
- Style: `border border-border`, monospace text, uppercase letter-spacing
- Hover: border brightens to `border-active`, text brightens to `text-secondary`
- Accent variant: border and text use `accent` color
- Uses `cn`

- [ ] **Step 3: Create TerminalBadge**

`src/components/ui/TerminalBadge.tsx`:
- Props: `variant?: "default" | "cosmic" | "legendary" | "rare" | "common"`, `children`, `className?`
- Small inline pill: tiny font, letter-spacing, border
- Variant colors: common=default, rare=accent, legendary=accent, cosmic=error color
- Uses `cn`

- [ ] **Step 4: Create StatusText**

`src/components/ui/StatusText.tsx`:
- Props: `children`, `cursor?: boolean`, `className?`
- Renders text with optional blinking cursor `_` appended
- Cursor uses the `.blink` CSS class
- Uses `cn`

- [ ] **Step 5: Verify build**

```bash
npx tsc --noEmit 2>&1 | grep -c "TerminalPanel\|TerminalButton\|TerminalBadge\|StatusText"
```
Expected: 0 errors from these new files

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/
git commit -m "feat: terminal UI primitives — Panel, Button, Badge, StatusText"
```

---

### Task 5: Route Group Structure + Layouts

**Files:**
- Create: `src/app/(portal)/layout.tsx`
- Move: `src/app/page.tsx` → `src/app/(portal)/page.tsx`
- Create: `src/app/(app)/layout.tsx`
- Move: `src/app/collection/page.tsx` → `src/app/(app)/collection/page.tsx`
- Move: `src/app/nft/[id]/page.tsx` → `src/app/(app)/nft/[id]/page.tsx`
- Create: `src/app/(app)/player/page.tsx` (placeholder)
- Rewrite: `src/components/layout/Navbar.tsx`

- [ ] **Step 1: Create directory structure**

```bash
mkdir -p src/app/\(portal\) src/app/\(app\)/player src/app/\(app\)/collection src/app/\(app\)/nft/\[id\]
```

- [ ] **Step 2: Create portal layout**

`src/app/(portal)/layout.tsx`:
- Minimal layout: just `WalletProvider` wrapping children
- No Navbar, no PlayerBar, no Footer
```tsx
import { WalletProvider } from "@/hooks/useWallet";
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <WalletProvider>{children}</WalletProvider>;
}
```

- [ ] **Step 3: Move portal page**

```bash
mv src/app/page.tsx src/app/\(portal\)/page.tsx
```

- [ ] **Step 4: Create app layout**

`src/app/(app)/layout.tsx`:
- Full chrome: WalletProvider > PlayerProvider > Navbar + children + PlayerBar
- Navbar and PlayerBar imported from their component paths
- `pb-14` on wrapper div for player bar clearance
```tsx
import { WalletProvider } from "@/hooks/useWallet";
import { PlayerProvider } from "@/hooks/usePlayer";
import Navbar from "@/components/layout/Navbar";
import PlayerBar from "@/components/player/PlayerBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WalletProvider>
      <PlayerProvider>
        <Navbar />
        <div className="flex-1 pb-14">{children}</div>
        <PlayerBar />
      </PlayerProvider>
    </WalletProvider>
  );
}
```

- [ ] **Step 5: Rewrite Navbar with terminal styling**

Rewrite `src/components/layout/Navbar.tsx`:
- "use client"
- Fixed top, `z-30` (use z-index from scale), solid `bg-bg` background (no blur)
- Left: VCEEZY logo in `font-display`, small (9-10px), letter-spacing
- Center: nav links — PLAYER, COLLECTION (use Next.js Link, active state detection via `usePathname`)
- Right: `ConnectButton` component (import from `@/components/wallet/ConnectButton` — will be rebuilt in Task 8)
- Mobile: hamburger icon toggle for links
- All monospace, terminal green accent
- Safe area inset: `pt-[env(safe-area-inset-top)]`
- Temporarily stub ConnectButton import if it doesn't compile yet — use a placeholder `<span>` with "[ connect ]"

- [ ] **Step 6: Move app pages**

```bash
mv src/app/collection/page.tsx src/app/\(app\)/collection/page.tsx
mv src/app/nft/\[id\]/page.tsx src/app/\(app\)/nft/\[id\]/page.tsx
rmdir src/app/collection src/app/nft/\[id\] src/app/nft 2>/dev/null; true
```

- [ ] **Step 7: Create player page placeholder**

`src/app/(app)/player/page.tsx`:
```tsx
export default function PlayerPage() {
  return <div className="flex items-center justify-center min-h-dvh font-body text-text-muted">Player — coming next</div>;
}
```

- [ ] **Step 8: Verify build**

```bash
npm run build 2>&1 | tail -20
```
May still have errors from old component imports in collection/nft pages — that's expected for now.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: route group structure — portal (no chrome) vs app (nav + player bar)"
```

---

### Task 6: Portal Page + Boot Sequence

**Files:**
- Create: `src/components/portal/BootSequence.tsx`
- Create: `src/components/portal/Portal.tsx`
- Rewrite: `src/app/(portal)/page.tsx`

- [ ] **Step 1: Create BootSequence controller**

`src/components/portal/BootSequence.tsx`:
- "use client"
- Manages animation state via `sessionStorage.getItem('vceezy_booted')`
- Checks `prefers-reduced-motion` via `window.matchMedia`
- If already booted or reduced-motion: set `phase = 'complete'` immediately
- Otherwise: sequence through phases with `setTimeout`:
  - `blank` (300ms) → `status` (type status lines) → `logo` (glitch in) → `subtitle` → `panels` → `enter` → `complete`
- Sets `sessionStorage.setItem('vceezy_booted', '1')` when sequence finishes
- Exposes phase via context or render prop pattern
- Children receive current phase to conditionally show/hide elements

- [ ] **Step 2: Create Portal component**

`src/components/portal/Portal.tsx`:
- "use client"
- Full-screen centered layout (`min-h-dvh flex flex-col items-center justify-center`)
- Uses BootSequence to wrap all content
- Elements animate in based on phase using `motion.div` with `opacity` + `translateY` only:
  - Corner label: `SYS_VCEEZY_V2`
  - Logo: "VCEEZY" in `font-display`, `clamp(36px, 8vw, 72px)`
    - Dark mode: green text-shadow glow, `::before`/`::after` RGB glitch (CSS, not JS)
    - Light mode: solid accent color
  - Subtitle: "a limitless music experience"
  - Enter button: TerminalButton linking to `/player`
  - Bottom panels grid (2-col): System Log (left) + About Project (right)
  - Status bar: StatusText "› initializing audio streams" with cursor

- [ ] **Step 3: Wire portal page**

Rewrite `src/app/(portal)/page.tsx`:
```tsx
import Portal from "@/components/portal/Portal";
export default function PortalPage() {
  return <Portal />;
}
```

- [ ] **Step 4: Verify portal renders**

```bash
npm run build 2>&1 | tail -10
```
Visit `http://localhost:3000` — should see the boot sequence and portal.

- [ ] **Step 5: Commit**

```bash
git add src/components/portal/ src/app/\(portal\)/page.tsx
git commit -m "feat: portal page with animated boot sequence"
```

---

### Task 7: Player Page (3-Column Layout)

**Files:**
- Create: `src/components/player/TrackList.tsx`
- Create: `src/components/player/NowPlaying.tsx`
- Create: `src/components/player/MetadataPanel.tsx`
- Rewrite: `src/components/player/Waveform.tsx` (CSS bars replacing canvas)
- Rewrite: `src/components/player/PlayerBar.tsx` (terminal status bar)
- Rewrite: `src/app/(app)/player/page.tsx`

- [ ] **Step 1: Rewrite Waveform as CSS bars**

`src/components/player/Waveform.tsx`:
- "use client"
- 30 `div` bars, each 2px wide, 3px gap
- Heights: predefined array of varying values (14-40px)
- Each bar has staggered `animation-delay`
- Keyframe: `scaleY(0.25)` → `scaleY(1)` → `scaleY(0.25)`, `ease-out`
- When `isPlaying=false`: all bars at low static height
- `prefers-reduced-motion`: static varying heights, no animation
- Color: `bg-accent` with `opacity-25`
- Props: `isPlaying: boolean`, `className?: string`

- [ ] **Step 2: Create TrackList**

`src/components/player/TrackList.tsx`:
- "use client"
- Props: `layout?: "vertical" | "horizontal"` (default: "vertical")
- Uses `usePlayer` hook
- Renders track list from `MOCK_TRACKS`
- Active track shows `▶` indicator, highlighted in accent color
- Click calls `play(track)` and `setPlaylist(MOCK_TRACKS)`
- **Vertical layout** (desktop sidebar): each row is number, title, duration (tabular-nums). Header: "archive // tracks"
- **Horizontal layout** (mobile): `flex overflow-x-auto`, compact card-style items showing title + duration inline, scrollable horizontally
- **Must use `export default`**

- [ ] **Step 3: Create NowPlaying**

`src/components/player/NowPlaying.tsx`:
- "use client"
- Uses `usePlayer` hook
- Album art: bordered square with ASCII placeholder
- Waveform component
- Track title in `font-heading` (VT323)
- Artist in muted text
- Progress bar: 1px line, filled portion with dot, click to seek
- Time: current/total in tabular-nums
- Controls: previous, play/pause (circle button), next
- Empty state: "select a track from the archive" message when `!currentTrack`

- [ ] **Step 4: Create MetadataPanel**

`src/components/player/MetadataPanel.tsx`:
- "use client"
- Uses `usePlayer` hook for current track
- Sections using TerminalPanel with headers: "nft data", "track info", "ownership", "attributes"
- Rarity badge using TerminalBadge
- Price highlighted in accent
- "mint nft →" TerminalButton at bottom
- Renders nothing meaningful when no track selected

- [ ] **Step 5: Rewrite PlayerBar as terminal status bar**

`src/components/player/PlayerBar.tsx`:
- "use client"
- **Must use `export default`** (the app layout imports it as a default import)
- This component serves as both the PlayerBar and StatusBar described in the spec (they are the same component)
- Fixed bottom, `z-40`, solid `bg-bg` (no blur), border-top
- `pb-[env(safe-area-inset-bottom)]`
- Layout: status text (▶ playing_) | track name | compact controls | volume
- Only shows when `currentTrack` exists
- Slide up entrance via `motion.div` (translateY + opacity only)

- [ ] **Step 6: Wire player page**

Rewrite `src/app/(app)/player/page.tsx`:
```tsx
"use client";
import TrackList from "@/components/player/TrackList";
import NowPlaying from "@/components/player/NowPlaying";
import MetadataPanel from "@/components/player/MetadataPanel";

export default function PlayerPage() {
  return (
    <div className="flex min-h-dvh pt-12">
      {/* 3-column: track list | now playing | metadata */}
      <aside className="hidden lg:block w-[260px] border-r border-border overflow-y-auto">
        <TrackList />
      </aside>
      <main className="flex-1 flex flex-col">
        {/* Mobile track list */}
        <div className="lg:hidden border-b border-border overflow-x-auto">
          <TrackList layout="horizontal" />
        </div>
        <NowPlaying />
      </main>
      <aside className="hidden lg:block w-[240px] border-l border-border overflow-y-auto">
        <MetadataPanel />
      </aside>
    </div>
  );
}
```

- [ ] **Step 7: Verify build + player works**

```bash
npm run build 2>&1 | tail -10
```
Visit `http://localhost:3000/player` — 3-column layout with track list, now playing, metadata.

- [ ] **Step 8: Commit**

```bash
git add src/components/player/ src/app/\(app\)/player/
git commit -m "feat: terminal player page — 3-column layout with tracklist, waveform, metadata"
```

---

### Task 8: Wallet ConnectButton + Collection + NFT Detail

**Files:**
- Rewrite: `src/components/wallet/ConnectButton.tsx`
- Rewrite: `src/components/collection/NFTCard.tsx`
- Rewrite: `src/components/collection/NFTGrid.tsx`
- Rewrite: `src/app/(app)/collection/page.tsx`
- Rewrite: `src/app/(app)/nft/[id]/page.tsx`

- [ ] **Step 1: Rewrite ConnectButton**

`src/components/wallet/ConnectButton.tsx`:
- "use client"
- **Must use `export default`** (Navbar imports it as default)
- Uses `useWallet` hook
- Disconnected: TerminalButton showing `[ connect ]`
- Connecting: show `connecting...` with blink
- Connected: show truncated account ID `[ 0.0.123...456 ]`, click opens dropdown
- Dropdown: full ID (copy button), balance, network badge (TerminalBadge), disconnect button
- Close on outside click + Escape
- All terminal-styled, monospace

- [ ] **Step 2: Update Navbar to use real ConnectButton**

Replace the placeholder in Navbar with the actual `ConnectButton` import.

- [ ] **Step 3: Rewrite NFTCard**

`src/components/collection/NFTCard.tsx`:
- TerminalPanel as container
- Album art (square, bordered)
- Title + artist in monospace
- Price with `ℏ` symbol
- Rarity badge using TerminalBadge
- Wrapped in Next.js Link to `/nft/[id]`
- No shadows, no glow — border only

- [ ] **Step 4: Rewrite NFTGrid**

`src/components/collection/NFTGrid.tsx`:
- Filter bar: TerminalButton pills for rarity (All, Common, Rare, Legendary, Cosmic)
- Sort: `<select>` styled with monospace
- Grid: `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4`
- `useMemo` for filtered/sorted list

- [ ] **Step 5: Rewrite collection page**

`src/app/(app)/collection/page.tsx`:
- Server component with metadata export
- `pt-16 pb-16` for nav/player clearance
- Title "ARCHIVE" in `font-heading`
- NFTGrid with all mock tracks

- [ ] **Step 6: Rewrite NFT detail page**

`src/app/(app)/nft/[id]/page.tsx`:
- "use client" with `useParams`
- 2-column layout (stacked on mobile)
- Left: album art in TerminalPanel
- Right: terminal data readout — title, artist, description, metadata rows, price, mint button, attributes
- Bottom: "more from archive" section
- 404: "NFT not found" with back link

- [ ] **Step 7: Full build verification**

```bash
npm run build
```
Expected: PASS with all routes:
```
Route (app)
├ ○ /                    (portal)
├ ○ /collection
├ ƒ /nft/[id]
└ ○ /player
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: terminal collection, NFT detail, wallet button — full redesign complete"
```

---

### Task 9: Responsive Polish + Accessibility

**Files:**
- Modify: various components from Tasks 5-8

- [ ] **Step 1: Verify responsive breakpoints**

Test all pages at 375px, 768px, 1024px, 1440px widths. Fix any layout issues:
- Player: 3-col (>=1024px) → NowPlaying + metadata stacked with horizontal tracklist above (768-1023px) → single column with NowPlaying first, tracklist below, metadata in collapsible section (<768px)
- Collection: 4-col → 3 → 2 → 1
- NFT detail: 2-col → stacked
- Portal: centered content should never overflow

- [ ] **Step 2: Keyboard accessibility audit**

Verify:
- All buttons have `aria-label` (icon-only buttons especially)
- Tab order is logical on every page
- Enter/Space activates buttons
- Escape closes dropdowns (wallet)
- Focus rings visible (`:focus-visible`)

- [ ] **Step 3: prefers-reduced-motion verification**

Test with reduced motion enabled:
- Boot sequence: everything appears instantly
- Waveform: static bars, no animation
- Blinking cursors: still (CSS respects media query)
- Page transitions: instant

- [ ] **Step 4: Light/dark mode verification**

Toggle system theme. Verify:
- All text passes WCAG AA contrast
- CRT effects only appear in dark mode
- Logo glow only in dark mode
- All borders and surfaces adapt

- [ ] **Step 5: Final build**

```bash
npm run build
```
Expected: clean build, all routes static/dynamic as expected.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "fix: responsive layout, accessibility, reduced-motion, theme polish"
```
