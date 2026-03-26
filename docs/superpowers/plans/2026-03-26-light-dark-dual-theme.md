# Light/Dark Dual Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create two completely different visual personalities — clean/modern light mode (Geist, rounded, shadows) and hacker terminal dark mode (monospace, square, CRT) — using CSS custom properties and Tailwind's `dark:` variant.

**Architecture:** CSS custom properties switch fonts, border-radius, and shadows between modes. Components use semantic tokens (`rounded-[--radius-panel]`, `shadow-[--shadow-card]`) that resolve differently per scheme. The portal page renders different components per scheme using a `useColorScheme` hook. All other pages use the same components with theme-adaptive styling.

**Tech Stack:** Next.js 16 App Router, Tailwind CSS 4 (`@theme inline`), `next/font/google` (Geist + Geist_Mono), CSS `prefers-color-scheme` media queries, Framer Motion.

---

### Task 1: Add Geist fonts to root layout

**Files:**
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Import Geist and Geist_Mono from next/font/google**

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono, Press_Start_2P, VT323, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const pressStart = Press_Start_2P({ variable: "--font-press-start", subsets: ["latin"], weight: "400", display: "swap" });
const vt323 = VT323({ variable: "--font-vt323", subsets: ["latin"], weight: "400", display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["300","400","500","700"], display: "swap" });

export const metadata: Metadata = {
  title: "VCEEZY — Where Music Lives",
  description: "A Universe of Sound. VCEEZY is a new form of music. Alive, evolving and connected. Own music NFTs on the Hedera network.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${pressStart.variable} ${vt323.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Verify fonts load**

Run: `npm run dev -- -p 4000`
Expected: No errors. Check browser DevTools → Elements → `<html>` tag has all 5 font CSS variables.

- [ ] **Step 3: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat: add Geist Sans and Geist Mono fonts to root layout"
```

---

### Task 2: Update globals.css with dual design tokens

**Files:**
- Modify: `src/app/globals.css`

The core of the dual-theme system. Light mode uses Geist + rounded + shadows. Dark mode uses terminal fonts + square + borders.

- [ ] **Step 1: Rewrite globals.css with complete dual token system**

```css
@import "tailwindcss";

/* ============================================================
   VCEEZY V2 — DUAL THEME DESIGN SYSTEM
   Light: Clean, modern, Geist typography, rounded, shadows
   Dark:  Hacker terminal, monospace, square, CRT effects
   ============================================================ */

@theme inline {
  /* Color tokens (light defaults) */
  --color-bg:              #FAFAF9;
  --color-surface:         #FFFFFF;
  --color-accent:          #18181B;
  --color-accent-soft:     #F4F4F5;
  --color-text-primary:    #18181B;
  --color-text-secondary:  #52525B;
  --color-text-muted:      #A1A1AA;
  --color-border:          #E4E4E7;
  --color-border-active:   #D4D4D8;
  --color-error:           #E5484D;
  --color-success:         #2b6940;

  /* Typography — switch via prefers-color-scheme */
  --font-display: var(--font-geist-sans);
  --font-heading: var(--font-geist-sans);
  --font-body:    var(--font-geist-sans);
  --font-mono:    var(--font-geist-mono);

  /* Animation */
  --animate-blink: blink 1.4s step-end infinite;

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
}

/* ============================================================
   LIGHT MODE — DEFAULT
   Clean, warm, rounded, shadowed
   ============================================================ */

:root {
  --color-bg:             #FAFAF9;
  --color-surface:        #FFFFFF;
  --color-accent:         #18181B;
  --color-accent-soft:    #F4F4F5;
  --color-text-primary:   #18181B;
  --color-text-secondary: #52525B;
  --color-text-muted:     #A1A1AA;
  --color-border:         #E4E4E7;
  --color-border-active:  #D4D4D8;
  --color-error:          #E5484D;
  --color-success:        #2b6940;

  /* Light mode fonts */
  --font-display: var(--font-geist-sans);
  --font-heading: var(--font-geist-sans);
  --font-body:    var(--font-geist-sans);
  --font-mono:    var(--font-geist-mono);

  /* Light mode shape */
  --radius-panel:  16px;
  --radius-button: 10px;
  --radius-badge:  9999px;
  --radius-input:  8px;

  /* Light mode elevation */
  --shadow-card:   0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03);
  --shadow-hover:  0 2px 8px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.06);
  --shadow-dropdown: 0 4px 16px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04);
}

/* ============================================================
   DARK MODE — TERMINAL AESTHETIC
   ============================================================ */

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg:             #0c0c0f;
    --color-surface:        #111116;
    --color-accent:         #85FF89;
    --color-accent-soft:    rgba(133, 255, 137, 0.06);
    --color-text-primary:   #85FF89;
    --color-text-secondary: rgba(133, 255, 137, 0.6);
    --color-text-muted:     rgba(133, 255, 137, 0.35);
    --color-border:         rgba(133, 255, 137, 0.08);
    --color-border-active:  rgba(133, 255, 137, 0.18);
    --color-error:          #FF006E;
    --color-success:        #85FF89;

    /* Dark mode fonts — terminal */
    --font-display: var(--font-press-start);
    --font-heading: var(--font-vt323);
    --font-body:    var(--font-jetbrains);
    --font-mono:    var(--font-jetbrains);

    /* Dark mode shape — sharp edges */
    --radius-panel:  0;
    --radius-button: 0;
    --radius-badge:  0;
    --radius-input:  0;

    /* Dark mode elevation — none (borders only) */
    --shadow-card:     none;
    --shadow-hover:    none;
    --shadow-dropdown: none;
  }
}

/* ============================================================
   BLINK UTILITY
   ============================================================ */

.blink {
  animation: var(--animate-blink);
}

@media (prefers-reduced-motion: reduce) {
  .blink,
  [class*="animate-"] {
    animation: none !important;
  }
}

/* ============================================================
   BASE TYPOGRAPHY
   ============================================================ */

h1, h2, h3, h4, h5, h6 {
  text-wrap: balance;
}

p {
  text-wrap: pretty;
}

/* ============================================================
   HTML / BODY BASE
   ============================================================ */

html {
  scroll-behavior: smooth;
  color-scheme: light dark;
  height: 100%;
}

body {
  font-family: var(--font-body, system-ui, sans-serif);
  background: var(--color-bg);
  color: var(--color-text-primary);
  min-height: 100%;
  overflow-x: hidden;
}

/* ============================================================
   CUSTOM SCROLLBAR
   ============================================================ */

::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

::-webkit-scrollbar-track {
  background: var(--color-bg);
}

::-webkit-scrollbar-thumb {
  background: var(--color-border-active);
  border-radius: 9999px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--color-accent);
}

* {
  scrollbar-width: thin;
  scrollbar-color: var(--color-border-active) var(--color-bg);
}

/* ============================================================
   CRT SCAN LINES — DARK MODE ONLY
   ============================================================ */

@media (prefers-color-scheme: dark) {
  body::before {
    content: "";
    position: fixed;
    inset: 0;
    z-index: 50;
    pointer-events: none;
    background: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 3px,
      rgba(133, 255, 137, 0.006) 3px,
      rgba(133, 255, 137, 0.006) 6px
    );
  }

  body::after {
    content: "";
    position: fixed;
    inset: 0;
    z-index: 49;
    pointer-events: none;
    background: radial-gradient(
      ellipse at center,
      transparent 65%,
      rgba(0, 0, 0, 0.4) 100%
    );
  }
}

/* Keep content above pseudo-elements */
body > * {
  position: relative;
  z-index: 1;
}
```

- [ ] **Step 2: Verify both modes render**

Run: `npm run dev -- -p 4000`
Expected: Light mode shows clean white background with dark text. Switch OS to dark mode → shows green-on-black terminal aesthetic. Fonts should switch between Geist (light) and monospace (dark).

- [ ] **Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: dual theme tokens — clean light mode, terminal dark mode"
```

---

### Task 3: Update UI primitives for dual-mode

**Files:**
- Modify: `src/components/ui/TerminalPanel.tsx`
- Modify: `src/components/ui/TerminalButton.tsx`
- Modify: `src/components/ui/TerminalBadge.tsx`
- Modify: `src/components/ui/StatusText.tsx`

These components need to be theme-adaptive: rounded + shadowed in light mode, bordered + square in dark mode.

- [ ] **Step 1: Update TerminalPanel**

The panel header prefix `› ` is a terminal aesthetic. In light mode, show a clean label instead. Use `dark:` variant for terminal-specific styling.

```tsx
import { cn } from "@/lib/cn";

interface TerminalPanelProps {
  header?: string;
  className?: string;
  children: React.ReactNode;
  as?: "div" | "section";
}

export function TerminalPanel({
  header,
  className,
  children,
  as: Tag = "div",
}: TerminalPanelProps) {
  return (
    <Tag
      className={cn(
        "border border-border bg-surface",
        "rounded-[--radius-panel] shadow-[--shadow-card]",
        className
      )}
    >
      {header && (
        <div className="border-b border-border px-4 py-3">
          <span className="dark:inline hidden text-text-muted">› </span>
          <span className="text-[11px] dark:text-[9px] uppercase tracking-[2px] dark:tracking-[3px] text-text-muted font-heading">
            {header}
          </span>
        </div>
      )}
      <div className="p-4">{children}</div>
    </Tag>
  );
}

export default TerminalPanel;
```

- [ ] **Step 2: Update TerminalButton**

Light mode: filled background on accent variant, rounded. Dark mode: bordered, square.

```tsx
"use client";

import Link from "next/link";
import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface TerminalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "accent";
  size?: "sm" | "md";
  className?: string;
  children: React.ReactNode;
  href?: string;
}

export function TerminalButton({
  variant = "default",
  size = "md",
  className,
  children,
  href,
  ...props
}: TerminalButtonProps) {
  const baseStyles = cn(
    "font-body text-[13px] dark:text-[9px] uppercase tracking-[1px] dark:tracking-[2px] transition-all duration-150 inline-flex items-center justify-center",
    "rounded-[--radius-button]",
    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
  );

  const variantStyles = {
    default: cn(
      /* Light: subtle fill */
      "bg-accent-soft text-text-secondary hover:bg-border hover:text-text-primary",
      /* Dark: bordered terminal */
      "dark:bg-transparent dark:border dark:border-border dark:text-text-muted dark:hover:border-border-active dark:hover:text-text-secondary"
    ),
    accent: cn(
      /* Light: solid dark button */
      "bg-accent text-white hover:bg-accent/90",
      /* Dark: bordered accent */
      "dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent/60 dark:hover:border-accent/60 dark:hover:text-accent"
    ),
  };

  const sizeStyles = {
    sm: "px-3 py-1.5",
    md: "px-5 py-2.5",
  };

  const classes = cn(baseStyles, variantStyles[variant], sizeStyles[size], className);

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export default TerminalButton;
```

- [ ] **Step 3: Update TerminalBadge**

Light mode: pill shape with soft background. Dark mode: square bordered.

```tsx
import { cn } from "@/lib/cn";

interface TerminalBadgeProps {
  variant?: "default" | "cosmic" | "legendary" | "rare" | "common";
  children: React.ReactNode;
  className?: string;
}

export function TerminalBadge({
  variant = "default",
  children,
  className,
}: TerminalBadgeProps) {
  const lightVariants: Record<NonNullable<TerminalBadgeProps["variant"]>, string> = {
    default: "bg-zinc-100 text-zinc-500 dark:bg-transparent dark:border-border dark:text-text-muted",
    common: "bg-zinc-100 text-zinc-500 dark:bg-transparent dark:border-border dark:text-text-muted",
    rare: "bg-emerald-50 text-emerald-700 dark:bg-transparent dark:border-accent/30 dark:text-accent/70",
    legendary: "bg-amber-50 text-amber-700 dark:bg-transparent dark:border-accent/40 dark:text-accent",
    cosmic: "bg-rose-50 text-rose-600 dark:bg-transparent dark:border-error/30 dark:text-error",
  };

  return (
    <span
      className={cn(
        "text-[10px] dark:text-[8px] tracking-[1px] uppercase px-2.5 py-0.5 inline-block font-medium",
        "rounded-[--radius-badge] dark:border",
        lightVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export default TerminalBadge;
```

- [ ] **Step 4: Update StatusText**

StatusText keeps the same structure but uses theme font naturally via CSS variables.

```tsx
import { cn } from "@/lib/cn";

interface StatusTextProps {
  children: React.ReactNode;
  cursor?: boolean;
  className?: string;
}

export function StatusText({
  children,
  cursor = false,
  className,
}: StatusTextProps) {
  return (
    <span
      className={cn(
        "text-text-muted text-[11px] dark:text-[9px] tracking-[1px] dark:tracking-[2px] uppercase",
        className
      )}
    >
      {children}
      {cursor && <span className="blink">_</span>}
    </span>
  );
}

export default StatusText;
```

- [ ] **Step 5: Verify primitives in both modes**

Run: `npm run dev -- -p 4000`
Navigate to `/collection` which uses TerminalPanel, TerminalBadge, TerminalButton.
Expected: Light mode shows rounded white cards with subtle shadows. Dark mode shows square bordered terminal panels.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/
git commit -m "feat: dual-mode UI primitives — rounded/shadow light, terminal dark"
```

---

### Task 4: Update Navbar for dual-mode

**Files:**
- Modify: `src/components/layout/Navbar.tsx`

Light mode: clean sans-serif nav, subtle border, modern hamburger icon. Dark mode: terminal nav (current).

- [ ] **Step 1: Update Navbar**

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";

const NAV_LINKS = [
  { label: "Player", darkLabel: "PLAYER", href: "/player" },
  { label: "Collection", darkLabel: "COLLECTION", href: "/collection" },
  { label: "Archive", darkLabel: "ARCHIVE", href: "/archive" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-30",
        "pt-[env(safe-area-inset-top)]",
        "bg-bg/80 backdrop-blur-lg dark:backdrop-blur-none dark:bg-bg border-b border-border"
      )}
    >
      <div className="flex items-center justify-between px-4 sm:px-6 h-14 dark:h-12 max-w-7xl mx-auto dark:mx-0">
        {/* Brand */}
        <Link href="/" className="flex items-center">
          <span className="font-display text-lg dark:text-[10px] font-bold dark:font-normal tracking-tight dark:tracking-[3px] text-text-primary dark:text-accent">
            VCEEZY
          </span>
        </Link>

        {/* Nav links (desktop) */}
        <div className="hidden md:flex items-center gap-8 dark:gap-6">
          {NAV_LINKS.map(({ label, darkLabel, href }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px] transition-colors",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-primary dark:text-text-secondary font-medium dark:font-normal"
                  : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary"
              )}
            >
              <span className="dark:hidden">{label}</span>
              <span className="hidden dark:inline">{darkLabel}</span>
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <ConnectButton />

          {/* Hamburger */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden text-text-muted hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="dark:hidden">
              <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="hidden dark:inline text-base leading-none">☰</span>
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className={cn(
          "md:hidden flex flex-col border-t border-border bg-bg px-4 sm:px-6 py-3 gap-4",
          "dark:bg-bg"
        )}>
          {NAV_LINKS.map(({ label, darkLabel, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px] transition-colors",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-primary dark:text-text-secondary"
                  : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary"
              )}
            >
              <span className="dark:hidden">{label}</span>
              <span className="hidden dark:inline">{darkLabel}</span>
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
```

- [ ] **Step 2: Verify navbar in both modes**

Run dev server, check `/player`.
Expected: Light mode shows clean frosted-glass nav with "VCEEZY" in bold Geist, sans-serif links. Dark mode shows terminal nav with monospace, uppercase tracking.

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/Navbar.tsx
git commit -m "feat: dual-mode navbar — frosted glass light, terminal dark"
```

---

### Task 5: Create light-mode portal + useColorScheme hook

**Files:**
- Create: `src/hooks/useColorScheme.ts`
- Create: `src/components/portal/PortalLight.tsx`
- Modify: `src/app/(portal)/page.tsx`

Light mode gets a clean hero page. Dark mode keeps the boot sequence + starfield.

- [ ] **Step 1: Create useColorScheme hook**

```ts
"use client";

import { useState, useEffect } from "react";

export function useColorScheme(): "light" | "dark" {
  const [scheme, setScheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setScheme(mq.matches ? "dark" : "light");

    const handler = (e: MediaQueryListEvent) => {
      setScheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return scheme;
}
```

- [ ] **Step 2: Create PortalLight component**

A clean, modern hero page with large typography, tagline, and enter button. No boot sequence, no starfield, no CRT.

```tsx
"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import TerminalButton from "@/components/ui/TerminalButton";

export default function PortalLight() {
  const router = useRouter();

  const handleEnter = useCallback(() => {
    router.push("/player");
  }, [router]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center relative px-6">
      {/* Subtle background gradient */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-bg via-bg to-accent-soft" />

      {/* Logo */}
      <motion.h1
        className="font-display text-[clamp(48px,10vw,96px)] font-bold tracking-tighter text-text-primary leading-none"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        VCEEZY
      </motion.h1>

      {/* Tagline */}
      <motion.p
        className="text-text-muted text-lg sm:text-xl mt-4 text-center max-w-md"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        A Universe of Sound
      </motion.p>

      {/* Subtitle */}
      <motion.p
        className="text-text-muted/70 text-sm mt-2 text-center max-w-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        Where fans don't just listen — they own the experience
      </motion.p>

      {/* Enter button */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="mt-10"
      >
        <TerminalButton variant="accent" size="md" onClick={handleEnter}>
          Enter
        </TerminalButton>
      </motion.div>

      {/* Bottom info */}
      <motion.div
        className="fixed bottom-0 left-0 right-0 border-t border-border px-6 py-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-text-muted">
          <div>
            <span className="text-text-secondary font-medium">Founded</span>
            <span className="ml-2">2021</span>
          </div>
          <div>
            <span className="text-text-secondary font-medium">Network</span>
            <span className="ml-2">Hedera</span>
          </div>
          <div>
            <span className="text-text-secondary font-medium">Collection</span>
            <span className="ml-2">1,111 NFTs</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
```

- [ ] **Step 3: Update portal page to switch based on color scheme**

```tsx
"use client";

import { useColorScheme } from "@/hooks/useColorScheme";
import Portal from "@/components/portal/Portal";
import PortalLight from "@/components/portal/PortalLight";

export default function PortalPage() {
  const scheme = useColorScheme();
  return scheme === "dark" ? <Portal /> : <PortalLight />;
}
```

- [ ] **Step 4: Verify both portals**

Run dev server.
Light mode: Clean hero with "VCEEZY" in Geist Bold, subtitle, enter button, bottom info bar.
Dark mode: Full terminal boot sequence with starfield and CRT effects.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useColorScheme.ts src/components/portal/PortalLight.tsx src/app/\(portal\)/page.tsx
git commit -m "feat: dual portal — clean hero light, terminal boot dark"
```

---

### Task 6: Update Player components for dual-mode

**Files:**
- Modify: `src/components/player/NowPlaying.tsx`
- Modify: `src/components/player/TrackList.tsx`
- Modify: `src/components/player/MetadataPanel.tsx`
- Modify: `src/components/player/PlayerBar.tsx`
- Modify: `src/components/player/Waveform.tsx`
- Modify: `src/app/(app)/player/page.tsx`

- [ ] **Step 1: Update player page layout**

Add rounded panels and subtle visual differences for light mode.

```tsx
"use client";

import TrackList from "@/components/player/TrackList";
import NowPlaying from "@/components/player/NowPlaying";
import MetadataPanel from "@/components/player/MetadataPanel";

export default function PlayerPage() {
  return (
    <div className="flex min-h-dvh pt-14 dark:pt-12">
      <aside className="hidden lg:block w-[260px] border-r border-border overflow-y-auto">
        <TrackList />
      </aside>
      <main className="flex-1 flex flex-col">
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

- [ ] **Step 2: Update NowPlaying**

Light mode: clean album art placeholder, smooth progress bar, modern controls. Dark mode: ASCII art, terminal controls.

```tsx
"use client";

import { useRef } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import Waveform from "@/components/player/Waveform";
import { cn } from "@/lib/cn";

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function NowPlaying() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    toggle,
    next,
    previous,
    seek,
  } = usePlayer();

  const barRef = useRef<HTMLDivElement>(null);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  if (!currentTrack) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 p-8">
        <span className="text-text-muted text-sm dark:text-[11px] tracking-normal dark:tracking-[2px] dark:uppercase">
          Select a track to start listening
        </span>
      </div>
    );
  }

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-8">
      {/* Album art */}
      <div className={cn(
        "w-[200px] h-[200px] dark:w-[160px] dark:h-[160px]",
        "bg-accent-soft dark:bg-accent/[0.03]",
        "border border-border",
        "rounded-[--radius-panel]",
        "flex items-center justify-center mb-6 dark:mb-4"
      )}>
        {/* Light mode: clean placeholder */}
        <span className="text-text-muted text-xs dark:hidden">
          {currentTrack.title}
        </span>
        {/* Dark mode: ASCII art */}
        <pre className="text-[8px] text-text-muted leading-tight select-none hidden dark:block">
{`  ╔══════╗
  ║ ◉    ║
  ║   ♫  ║
  ║    ◉ ║
  ╚══════╝`}
        </pre>
      </div>

      {/* Waveform */}
      <Waveform isPlaying={isPlaying} className="my-4 dark:my-6 h-10 w-60" />

      {/* Title */}
      <h2 className="font-heading text-2xl dark:text-2xl font-semibold dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px]">
        {currentTrack.title}
      </h2>

      {/* Artist */}
      <p className="text-sm dark:text-[9px] text-text-muted tracking-normal dark:tracking-[4px] dark:uppercase mt-1 mb-8">
        {currentTrack.artist}
      </p>

      {/* Progress bar */}
      <div className="flex items-center gap-3 w-full max-w-xs">
        <span className="tabular-nums text-xs dark:text-[9px] text-text-muted font-mono">
          {formatTime(currentTime)}
        </span>
        <div
          ref={barRef}
          role="slider"
          aria-label="Seek"
          aria-valuenow={Math.round(currentTime)}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          tabIndex={0}
          onClick={handleSeek}
          className="relative flex-1 h-1 dark:h-[1px] bg-border rounded-full dark:rounded-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-4"
        >
          <div
            className="absolute inset-y-0 left-0 bg-text-primary dark:bg-accent/40 rounded-full dark:rounded-none"
            style={{ width: `${progress * 100}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 dark:w-[6px] dark:h-[6px] bg-text-primary dark:bg-accent rounded-full -translate-x-1/2 shadow-sm dark:shadow-none"
            style={{ left: `${progress * 100}%` }}
          />
        </div>
        <span className="tabular-nums text-xs dark:text-[9px] text-text-muted font-mono">
          {formatTime(duration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-8 dark:gap-6 mt-8">
        <button
          type="button"
          onClick={previous}
          aria-label="Previous track"
          className="text-text-muted hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden">
            <path d="M4 4h2v12H4V4zm12 6L8 16V4l8 6z" />
          </svg>
          <span className="hidden dark:inline text-sm">⟨⟨</span>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause" : "Play"}
          className={cn(
            "flex items-center justify-center w-12 h-12 dark:w-[44px] dark:h-[44px]",
            "rounded-full",
            "bg-text-primary text-bg dark:bg-transparent dark:text-accent",
            "dark:border dark:border-border-active",
            "hover:opacity-90 dark:hover:text-text-secondary transition-all",
            "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          )}
        >
          {isPlaying ? (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden">
                <rect x="3" y="2" width="4" height="12" rx="1" />
                <rect x="9" y="2" width="4" height="12" rx="1" />
              </svg>
              <span className="hidden dark:inline">▮▮</span>
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden">
                <path d="M4 2l10 6-10 6V2z" />
              </svg>
              <span className="hidden dark:inline">▶</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Next track"
          className="text-text-muted hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden">
            <path d="M14 4h2v12h-2V4zM4 10l8-6v12l-8-6z" />
          </svg>
          <span className="hidden dark:inline text-sm">⟩⟩</span>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Update TrackList**

```tsx
"use client";

import { useEffect } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { MOCK_TRACKS } from "@/data/tracks";
import { cn } from "@/lib/cn";

interface TrackListProps {
  layout?: "vertical" | "horizontal";
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TrackList({ layout = "vertical" }: TrackListProps) {
  const { playlist, currentTrack, play, setPlaylist } = usePlayer();

  useEffect(() => {
    if (playlist.length === 0) {
      setPlaylist(MOCK_TRACKS);
    }
  }, [playlist.length, setPlaylist]);

  const tracks = playlist.length > 0 ? playlist : MOCK_TRACKS;

  if (layout === "horizontal") {
    return (
      <div
        className="flex overflow-x-auto gap-2 p-3"
        style={{ scrollbarWidth: "none" }}
      >
        {tracks.map((track) => {
          const isActive = currentTrack?.id === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => play(track)}
              aria-label={`Play ${track.title}`}
              aria-pressed={isActive}
              className={cn(
                "px-3 py-2 text-[12px] dark:text-[10px] whitespace-nowrap transition-colors",
                "rounded-[--radius-button] dark:rounded-none",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                isActive
                  ? "bg-accent-soft dark:bg-transparent text-text-primary dark:text-accent border border-border dark:border-accent/30"
                  : "bg-transparent text-text-muted hover:text-text-primary dark:hover:text-text-secondary border border-transparent dark:border-border hover:border-border"
              )}
            >
              {track.title} · {formatTime(track.duration)}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <div className="text-xs dark:text-[9px] tracking-normal dark:tracking-[2px] text-text-muted dark:uppercase p-4 border-b border-border font-medium">
        <span className="dark:hidden">Tracks</span>
        <span className="hidden dark:inline">archive // tracks</span>
      </div>
      {tracks.map((track, index) => {
        const isActive = currentTrack?.id === track.id;
        return (
          <button
            key={track.id}
            type="button"
            onClick={() => play(track)}
            aria-label={`Play ${track.title}`}
            aria-pressed={isActive}
            className={cn(
              "flex items-center gap-3 px-4 py-3 border-b border-border/50 cursor-pointer transition-colors w-full text-left",
              "hover:bg-accent-soft dark:hover:bg-accent/[0.03]",
              "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-[-2px]",
              isActive && "bg-accent-soft dark:bg-accent/[0.05]"
            )}
          >
            <span className="tabular-nums text-xs dark:text-[9px] text-text-muted min-w-[18px] font-mono">
              {isActive ? "▶" : String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "text-sm dark:text-[11px] truncate flex-1",
                isActive ? "text-text-primary dark:text-accent font-medium dark:font-normal" : "text-text-secondary"
              )}
            >
              {track.title}
            </span>
            <span className="tabular-nums text-xs dark:text-[9px] text-text-muted ml-auto font-mono">
              {formatTime(track.duration)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 4: Update MetadataPanel**

The metadata panel uses TerminalPanel internally, which already handles dual-mode. Update the Row component styling and the mint button area.

```tsx
"use client";

import { usePlayer } from "@/hooks/usePlayer";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { TerminalBadge } from "@/components/ui/TerminalBadge";
import { TerminalButton } from "@/components/ui/TerminalButton";
import { cn } from "@/lib/cn";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function Row({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex justify-between py-1.5 dark:py-1 text-[12px] dark:text-[10px]", className)}>
      <span className="text-text-muted uppercase text-[11px] dark:text-[9px]">{label}</span>
      <span className="text-text-secondary tabular-nums">{children}</span>
    </div>
  );
}

export default function MetadataPanel() {
  const { currentTrack } = usePlayer();

  if (!currentTrack) {
    return (
      <div className="p-4">
        <span className="text-text-muted text-xs dark:text-[9px] tracking-normal dark:tracking-[2px] dark:uppercase">
          <span className="dark:hidden">No track selected</span>
          <span className="hidden dark:inline">no track selected</span>
        </span>
      </div>
    );
  }

  const { nft } = currentTrack;

  return (
    <div className="flex flex-col gap-3 dark:gap-0 p-3 dark:p-0">
      <TerminalPanel header="nft data">
        <Row label="Token">{nft.tokenId}</Row>
        <Row label="Serial">#{nft.serialNumber}</Row>
        <Row label="Edition">{nft.edition}</Row>
        <div className="flex justify-between py-1.5 dark:py-1 text-[12px] dark:text-[10px]">
          <span className="text-text-muted uppercase text-[11px] dark:text-[9px]">Rarity</span>
          <TerminalBadge variant={nft.rarity}>{nft.rarity}</TerminalBadge>
        </div>
      </TerminalPanel>

      <TerminalPanel header="track info">
        <Row label="BPM">{currentTrack.bpm}</Row>
        <Row label="Genre">{currentTrack.genre}</Row>
        <Row label="Duration">{formatTime(currentTrack.duration)}</Row>
      </TerminalPanel>

      <TerminalPanel header="ownership">
        <Row label="Price">
          <span className="text-success dark:text-accent font-semibold dark:font-normal">
            ℏ {nft.price.toLocaleString()}
          </span>
        </Row>
        <Row label="Owner">{nft.owner || "Unclaimed"}</Row>
        <Row label="Minted">{nft.mintDate || "TBA"}</Row>
      </TerminalPanel>

      <TerminalPanel header="attributes">
        {currentTrack.attributes.map((attr) => (
          <Row key={attr.trait} label={attr.trait}>
            {attr.value}
          </Row>
        ))}
      </TerminalPanel>

      <div className="p-0 dark:p-4">
        <TerminalButton variant="accent" className="w-full">
          <span className="dark:hidden">Mint NFT</span>
          <span className="hidden dark:inline">mint nft →</span>
        </TerminalButton>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Update PlayerBar**

```tsx
"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePlayer } from "@/hooks/usePlayer";
import { StatusText } from "@/components/ui/StatusText";

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    volume,
    toggle,
    next,
    previous,
  } = usePlayer();
  const reduceMotion = useReducedMotion();

  if (!currentTrack) return null;

  const filledBlocks = Math.round(volume * 6);
  const emptyBlocks = 6 - filledBlocks;
  const volumeBar = "█".repeat(filledBlocks) + "░".repeat(emptyBlocks);

  return (
    <AnimatePresence>
      <motion.div
        key="player-bar"
        role="region"
        aria-label="Music player"
        initial={{ y: reduceMotion ? 0 : 56, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduceMotion ? 0 : 56, opacity: 0 }}
        transition={{ type: "spring", stiffness: 340, damping: 32 }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-bg/80 backdrop-blur-lg dark:backdrop-blur-none dark:bg-bg border-t border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center px-5 h-14 gap-4 max-w-7xl mx-auto dark:mx-0">
          {/* Status */}
          <StatusText cursor>
            {isPlaying ? "▶ playing" : "▮▮ paused"}
          </StatusText>

          {/* Track name */}
          <span className="text-sm dark:text-[10px] text-text-secondary truncate">
            {currentTrack.title}
          </span>

          {/* Controls */}
          <div className="ml-auto flex items-center gap-4 dark:gap-3 text-text-muted">
            <button
              type="button"
              onClick={previous}
              aria-label="Previous track"
              className="hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden">
                <path d="M4 4h2v12H4V4zm12 6L8 16V4l8 6z" />
              </svg>
              <span className="hidden dark:inline text-[11px]">⟨⟨</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              {isPlaying ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden">
                    <rect x="3" y="2" width="4" height="12" rx="1" />
                    <rect x="9" y="2" width="4" height="12" rx="1" />
                  </svg>
                  <span className="hidden dark:inline text-[11px]">▮▮</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="dark:hidden">
                    <path d="M4 2l10 6-10 6V2z" />
                  </svg>
                  <span className="hidden dark:inline text-[11px]">▶</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className="dark:hidden">
                <path d="M14 4h2v12h-2V4zM4 10l8-6v12l-8-6z" />
              </svg>
              <span className="hidden dark:inline text-[11px]">⟩⟩</span>
            </button>
          </div>

          {/* Volume — dark mode only (terminal aesthetic) */}
          <span className="hidden dark:inline text-[9px] text-text-muted">
            vol {volumeBar}
          </span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
```

- [ ] **Step 6: Update Waveform**

The waveform colors should adapt. In light mode use a softer color.

```tsx
"use client";

import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

interface WaveformProps {
  isPlaying: boolean;
  className?: string;
}

const BAR_HEIGHTS = [
  18, 24, 14, 30, 22, 36, 16, 28, 40, 20,
  32, 14, 26, 38, 18, 34, 22, 16, 30, 24,
  36, 20, 28, 14, 32, 40, 18, 26, 34, 22,
];

export default function Waveform({ isPlaying, className }: WaveformProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <style>{`
        @keyframes wave-bar {
          0%, 100% { transform: scaleY(0.25); }
          50% { transform: scaleY(1); }
        }
      `}</style>
      <div
        className={cn("flex items-end justify-center gap-[3px]", className)}
        aria-hidden="true"
      >
        {BAR_HEIGHTS.map((height, i) => {
          const delay = (i / BAR_HEIGHTS.length) * 1.4;

          const style: React.CSSProperties = {
            height: `${height}px`,
            width: "2px",
          };

          if (reduceMotion) {
            style.transform = `scaleY(${height / 40})`;
          } else if (isPlaying) {
            style.animation = `wave-bar 1.4s ease-out infinite`;
            style.animationDelay = `${delay}s`;
          } else {
            style.transform = "scaleY(0.2)";
            style.transition = "transform 0.3s ease";
          }

          return (
            <div
              key={i}
              className="bg-text-primary/20 dark:bg-accent opacity-100 dark:opacity-25"
              style={style}
            />
          );
        })}
      </div>
    </>
  );
}
```

- [ ] **Step 7: Verify player in both modes**

Run dev server, navigate to `/player`, select a track.
Light mode: Clean rounded album art, smooth progress bar with large handle, SVG icon buttons, frosted player bar.
Dark mode: ASCII art, terminal progress bar, text symbol controls, volume bar with block characters.

- [ ] **Step 8: Commit**

```bash
git add src/components/player/ src/app/\(app\)/player/page.tsx
git commit -m "feat: dual-mode player — modern light, terminal dark"
```

---

### Task 7: Update Collection + NFT Detail pages

**Files:**
- Modify: `src/components/collection/NFTCard.tsx`
- Modify: `src/components/collection/NFTGrid.tsx`
- Modify: `src/app/(app)/collection/page.tsx`
- Modify: `src/app/(app)/nft/[id]/page.tsx`

- [ ] **Step 1: Update NFTCard**

```tsx
import Link from "next/link";
import TerminalPanel from "@/components/ui/TerminalPanel";
import TerminalBadge from "@/components/ui/TerminalBadge";
import type { MusicNFT } from "@/lib/types";

interface NFTCardProps {
  nft: MusicNFT;
}

export default function NFTCard({ nft }: NFTCardProps) {
  const abbreviated =
    nft.title.length > 18 ? nft.title.slice(0, 16) + "…" : nft.title;

  return (
    <Link href={`/nft/${nft.id}`} className="block group focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2">
      <TerminalPanel className="group-hover:shadow-[--shadow-hover] dark:group-hover:shadow-none group-hover:border-border-active transition-all duration-200">
        {/* Album art placeholder */}
        <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] border border-border rounded-[--radius-input] dark:rounded-none flex items-center justify-center text-xs dark:text-[8px] text-text-muted -mx-4 -mt-4 mb-0 overflow-hidden">
          {abbreviated}
        </div>

        {/* Info */}
        <div className="p-3 -mx-4 -mb-4">
          <p className="text-sm dark:text-[11px] text-text-primary dark:text-text-secondary font-medium dark:font-normal truncate">{nft.title}</p>
          <p className="text-xs dark:text-[9px] text-text-muted mt-0.5">{nft.artist}</p>
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm dark:text-[10px] text-success dark:text-accent tabular-nums font-mono font-medium dark:font-normal">
              ℏ {nft.nft.price.toLocaleString()}
            </span>
            <TerminalBadge variant={nft.nft.rarity}>
              {nft.nft.rarity.toUpperCase()}
            </TerminalBadge>
          </div>
        </div>
      </TerminalPanel>
    </Link>
  );
}
```

- [ ] **Step 2: Update NFTGrid**

```tsx
"use client";

import { useState, useMemo } from "react";
import NFTCard from "@/components/collection/NFTCard";
import { cn } from "@/lib/cn";
import type { MusicNFT } from "@/lib/types";

type RarityFilter = "ALL" | "COMMON" | "RARE" | "LEGENDARY" | "COSMIC";
type SortOption = "price-asc" | "price-desc" | "name-asc";

const RARITY_OPTIONS: RarityFilter[] = ["ALL", "COMMON", "RARE", "LEGENDARY", "COSMIC"];

interface NFTGridProps {
  nfts: MusicNFT[];
}

export default function NFTGrid({ nfts }: NFTGridProps) {
  const [filter, setFilter] = useState<RarityFilter>("ALL");
  const [sort, setSort] = useState<SortOption>("price-asc");

  const filtered = useMemo(() => {
    let result = filter === "ALL"
      ? nfts
      : nfts.filter((n) => n.nft.rarity.toUpperCase() === filter);

    if (sort === "price-asc") {
      result = [...result].sort((a, b) => a.nft.price - b.nft.price);
    } else if (sort === "price-desc") {
      result = [...result].sort((a, b) => b.nft.price - a.nft.price);
    } else if (sort === "name-asc") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [nfts, filter, sort]);

  return (
    <div>
      {/* Filter + Sort bar */}
      <div className="flex gap-2 mb-6 flex-wrap items-center">
        {RARITY_OPTIONS.map((option) => (
          <button
            key={option}
            onClick={() => setFilter(option)}
            aria-pressed={filter === option}
            className={cn(
              "text-xs dark:text-[9px] uppercase tracking-[0.5px] dark:tracking-[1px] px-3 dark:px-2.5 py-1.5 dark:py-1 transition-colors cursor-pointer",
              "rounded-[--radius-button]",
              "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
              filter === option
                ? "bg-accent text-white dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent"
                : "bg-accent-soft dark:bg-transparent text-text-muted hover:text-text-primary dark:hover:text-text-secondary dark:border dark:border-border"
            )}
          >
            {option}
          </button>
        ))}

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className={cn(
            "bg-surface dark:bg-bg border border-border text-text-muted text-xs dark:text-[9px] px-2 py-1.5 dark:p-1 ml-auto cursor-pointer",
            "rounded-[--radius-input]"
          )}
        >
          <option value="price-asc">Price: Low</option>
          <option value="price-desc">Price: High</option>
          <option value="name-asc">Name: A-Z</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((nft) => (
          <NFTCard key={nft.id} nft={nft} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-text-muted text-sm dark:text-[10px] mt-8">No NFTs found for this filter.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Update collection page**

```tsx
import { MOCK_TRACKS } from "@/data/tracks";
import NFTGrid from "@/components/collection/NFTGrid";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Collection | VCEEZY",
  description: "Browse the VCEEZY music NFT collection",
};

export default function CollectionPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <h1 className="font-heading text-3xl font-bold dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-1 dark:mb-2">
        <span className="dark:hidden">Collection</span>
        <span className="hidden dark:inline">ARCHIVE</span>
      </h1>
      <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase mb-8">
        1,111 pieces across three collections — Frequencies V1, V2, and Lost Tapes
      </p>
      <NFTGrid nfts={MOCK_TRACKS} />
    </div>
  );
}
```

- [ ] **Step 4: Update NFT detail page**

```tsx
"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { TRACKS_BY_ID, MOCK_TRACKS } from "@/data/tracks";
import TerminalPanel from "@/components/ui/TerminalPanel";
import TerminalButton from "@/components/ui/TerminalButton";
import TerminalBadge from "@/components/ui/TerminalBadge";
import NFTCard from "@/components/collection/NFTCard";

export default function NFTDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : "";
  const track = TRACKS_BY_ID[id];

  if (!track) {
    return (
      <div className="pt-20 dark:pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <Link
          href="/collection"
          className="text-sm dark:text-[9px] text-text-muted dark:uppercase tracking-normal dark:tracking-[2px] hover:text-text-primary dark:hover:text-text-secondary mb-8 inline-block"
        >
          ← Back to Collection
        </Link>
        <h1 className="font-heading text-3xl font-bold dark:font-normal text-error tracking-tight dark:tracking-[3px] mt-8">
          <span className="dark:hidden">Not Found</span>
          <span className="hidden dark:inline">NFT NOT FOUND</span>
        </h1>
        <p className="text-text-muted text-sm dark:text-[10px] mt-2">
          The requested NFT does not exist in the collection.
        </p>
      </div>
    );
  }

  const relatedNfts = MOCK_TRACKS.filter((t) => t.id !== track.id).slice(0, 4);

  return (
    <div className="pt-20 dark:pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      {/* Back link */}
      <Link
        href="/collection"
        className="text-sm dark:text-[9px] text-text-muted dark:uppercase tracking-normal dark:tracking-[2px] hover:text-text-primary dark:hover:text-text-secondary mb-8 inline-block"
      >
        ← Back to Collection
      </Link>

      {/* Main 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-4">
        {/* Left: album art */}
        <TerminalPanel>
          <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] border border-border rounded-[--radius-input] dark:rounded-none flex items-center justify-center text-sm dark:text-[10px] text-text-muted -mx-4 -my-4">
            {track.title}
          </div>
        </TerminalPanel>

        {/* Right: data readout */}
        <div>
          <h1 className="font-heading text-3xl dark:text-4xl font-bold dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px]">
            {track.title}
          </h1>
          <p className="text-text-secondary text-sm mt-1">{track.artist}</p>
          <p className="text-text-muted text-sm dark:text-[10px] leading-relaxed mt-4 mb-6">
            {track.description}
          </p>

          {/* NFT data */}
          <TerminalPanel header="nft data">
            {[
              { key: "Edition", value: track.nft.edition },
              { key: "Token ID", value: track.nft.tokenId },
              { key: "Serial", value: String(track.nft.serialNumber) },
              { key: "Rarity", value: null },
              { key: "Mint Date", value: track.nft.mintDate ?? "—" },
            ].map(({ key, value }) => (
              <div key={key} className="flex justify-between py-2 dark:py-1.5 text-sm dark:text-[10px]">
                <span className="text-text-muted uppercase text-xs dark:text-[9px]">{key}</span>
                {key === "Rarity" ? (
                  <TerminalBadge variant={track.nft.rarity}>
                    {track.nft.rarity.toUpperCase()}
                  </TerminalBadge>
                ) : (
                  <span className="text-text-secondary">{value}</span>
                )}
              </div>
            ))}
          </TerminalPanel>

          {/* Price + mint */}
          <div className="flex items-center justify-between mt-6">
            <span className="text-success dark:text-accent font-heading text-2xl dark:text-3xl font-bold dark:font-normal">
              ℏ {track.nft.price.toLocaleString()}
            </span>
            <TerminalButton variant="accent">
              <span className="dark:hidden">Mint NFT</span>
              <span className="hidden dark:inline">Mint This NFT →</span>
            </TerminalButton>
          </div>

          {/* Attributes */}
          <div className="flex flex-wrap gap-2 mt-6">
            {track.attributes.map((attr) => (
              <div key={attr.trait} className="border border-border rounded-[--radius-input] px-3 py-2">
                <p className="text-[10px] dark:text-[8px] text-text-muted uppercase tracking-[1px]">{attr.trait}</p>
                <p className="text-sm dark:text-[10px] text-text-secondary mt-0.5">{attr.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* More from collection */}
      <div className="mt-16">
        <h2 className="font-heading text-xl font-semibold dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px] mb-1 dark:mb-2">
          <span className="dark:hidden">More from Collection</span>
          <span className="hidden dark:inline">MORE FROM ARCHIVE</span>
        </h2>
        <p className="text-text-muted text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px] mb-6">Related tracks</p>

        <div className="flex gap-4 overflow-x-auto pb-2 lg:overflow-visible lg:grid lg:grid-cols-4 lg:pb-0">
          {relatedNfts.map((nft) => (
            <div key={nft.id} className="min-w-[200px] lg:min-w-0">
              <NFTCard nft={nft} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Verify collection pages in both modes**

Navigate to `/collection` and click on an NFT to see `/nft/[id]`.
Light mode: Clean white cards with shadows, rounded corners, filled filter buttons, clean typography.
Dark mode: Terminal panels with borders, square corners, text-only controls.

- [ ] **Step 6: Commit**

```bash
git add src/components/collection/ src/app/\(app\)/collection/page.tsx src/app/\(app\)/nft/
git commit -m "feat: dual-mode collection and NFT detail pages"
```

---

### Task 8: Update ConnectButton for dual-mode

**Files:**
- Modify: `src/components/wallet/ConnectButton.tsx`

- [ ] **Step 1: Update ConnectButton**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { cn } from "@/lib/cn";

interface ConnectButtonProps {
  className?: string;
}

function truncateAccountId(id: string): string {
  if (id.length <= 12) return id;
  return `${id.slice(0, 7)}...${id.slice(-3)}`;
}

export default function ConnectButton({ className }: ConnectButtonProps) {
  const { isConnected, isConnecting, accountId, balance, network, connect, disconnect } =
    useWallet();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDropdownOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const baseButtonClass = cn(
    "text-[13px] dark:text-[9px] px-3 py-1.5 uppercase tracking-[1px] dark:tracking-[2px] transition-colors cursor-pointer",
    "rounded-[--radius-button]",
    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
  );

  if (isConnecting) {
    return (
      <button
        disabled
        className={cn(
          baseButtonClass,
          "bg-accent-soft dark:bg-transparent dark:border dark:border-border text-text-muted opacity-70",
          className
        )}
      >
        <span className="dark:hidden">Connecting...</span>
        <span className="hidden dark:inline">connecting<span className="blink">_</span></span>
      </button>
    );
  }

  if (isConnected && accountId) {
    return (
      <div ref={containerRef} className="relative">
        <button
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-label={`Wallet: ${accountId}. Click to open wallet menu`}
          aria-expanded={dropdownOpen}
          className={cn(
            baseButtonClass,
            "bg-accent-soft dark:bg-transparent text-text-secondary dark:text-accent/60",
            "hover:bg-border dark:hover:border-accent/50 dark:hover:text-accent/80",
            "dark:border dark:border-accent/30",
            className
          )}
        >
          <span className="dark:hidden">{truncateAccountId(accountId)}</span>
          <span className="hidden dark:inline">[ {truncateAccountId(accountId)} ]</span>
        </button>

        {dropdownOpen && (
          <div className={cn(
            "absolute right-0 top-full mt-2 dark:mt-1 bg-surface dark:bg-bg border border-border p-4 dark:p-3 min-w-[220px] dark:min-w-[200px] z-50",
            "rounded-[--radius-panel] shadow-[--shadow-dropdown]"
          )}>
            <div className="flex items-center justify-between mb-3 dark:mb-2">
              <span className="text-sm dark:text-[10px] text-text-secondary">{accountId}</span>
              <button
                onClick={() => void navigator.clipboard.writeText(accountId)}
                aria-label="Copy account ID"
                className="text-xs dark:text-[9px] text-text-muted hover:text-text-primary dark:hover:text-text-secondary ml-2 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
              >
                <span className="dark:hidden">Copy</span>
                <span className="hidden dark:inline">[copy]</span>
              </button>
            </div>

            <div className="text-success dark:text-accent text-sm dark:text-[10px] font-medium dark:font-normal mb-1">
              ℏ {balance?.toLocaleString() || "0"}
            </div>

            <div className="text-text-muted text-xs dark:text-[9px] mb-4 dark:mb-3">{network}</div>

            <button
              onClick={() => {
                void disconnect();
                setDropdownOpen(false);
              }}
              className="text-error text-xs dark:text-[9px] hover:underline cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <span className="dark:hidden">Disconnect</span>
              <span className="hidden dark:inline">disconnect</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={() => void connect()}
      className={cn(
        baseButtonClass,
        "bg-accent text-white dark:bg-transparent dark:text-text-muted",
        "hover:bg-accent/90 dark:hover:border-border-active dark:hover:text-text-secondary",
        "dark:border dark:border-border",
        className
      )}
    >
      <span className="dark:hidden">Connect</span>
      <span className="hidden dark:inline">[ connect ]</span>
    </button>
  );
}
```

- [ ] **Step 2: Verify wallet button in both modes**

Check the navbar. Click connect.
Light mode: Clean filled button "Connect", rounded dropdown with shadow on connect.
Dark mode: Bordered `[ connect ]` button, square dropdown with border.

- [ ] **Step 3: Commit**

```bash
git add src/components/wallet/ConnectButton.tsx
git commit -m "feat: dual-mode wallet connect button"
```

---

### Task 9: Update App layout padding for dual-mode

**Files:**
- Modify: `src/app/(app)/layout.tsx`

- [ ] **Step 1: Read and update app layout**

The app layout wraps all non-portal pages. Update padding to account for the taller light-mode navbar (h-14 vs h-12).

Check the current layout first, then update the children wrapper with `dark:pb-14` if needed and the paddings.

```tsx
// Only change needed: adjust the padding class on children wrapper
// from "pb-14" to "pb-14" (stays same — player bar height is the same)
// No other changes needed — Navbar and PlayerBar handle their own dual styling
```

Verify that the layout renders correctly with the new navbar height in both modes.

- [ ] **Step 2: Commit (only if changes were made)**

```bash
git add src/app/\(app\)/layout.tsx
git commit -m "fix: adjust app layout padding for dual-mode navbar"
```

---

### Task 10: Build verification

**Files:** None (verification only)

- [ ] **Step 1: Run the build**

```bash
npm run build
```

Expected: Build succeeds with no TypeScript errors.

- [ ] **Step 2: Smoke test all pages in both modes**

Start dev server and check:
- `/` (portal) — Light: clean hero. Dark: terminal boot sequence.
- `/player` — Light: rounded cards, SVG controls. Dark: terminal panels, text controls.
- `/collection` — Light: white cards with shadows, filled filter buttons. Dark: bordered cards, text buttons.
- `/nft/freq-001` — Light: rounded detail page. Dark: terminal detail page.
- `/archive` — Should inherit theme changes from TerminalPanel/etc automatically.

Toggle OS color scheme to verify both modes.

- [ ] **Step 3: Check font rendering**

Inspect the body element in DevTools:
- Light mode: `font-family` should resolve to Geist Sans
- Dark mode: `font-family` should resolve to JetBrains Mono

- [ ] **Step 4: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: dual-theme polish and build fixes"
```
