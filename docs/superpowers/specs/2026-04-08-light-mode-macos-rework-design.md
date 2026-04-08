# Light Mode macOS Rework — Design Spec

## Overview

Rework the VCEEZY light mode homepage from a desktop-icon-grid layout to a true macOS desktop experience: full-screen video wallpaper, authentic macOS dock with magnification physics, and a Finder window housing all site sections as folders. Mobile becomes an iOS-inspired experience. Approach A — refactor existing components in place.

---

## Desktop

### 1. Desktop Surface

- The existing hero video becomes a full-viewport wallpaper: `position: fixed`, `inset: 0`, `object-fit: cover`, looping, muted, autoplay
- No grid overlay, no gradient fade — raw video fills the screen
- Everything else (dock, Finder, navbar, content windows) floats on top via z-index

### 2. Navbar

- Stays structurally identical (Logo, links, connect button, hamburger)
- **Forced to dark mode styling** on the light-mode homepage: white text, dark glass backdrop blur, dark hamburger icon
- **Theme toggle removed** from the navbar — that role moves to the VCEEZY dock icon
- On non-homepage routes, navbar behaves as it does today but the theme toggle **stays** on non-homepage routes (since the dock is homepage-only, users need the navbar toggle to switch themes from other pages)

### 3. Dock

Four icons in a glass pill, fixed to bottom center, ~12px from bottom edge.

**Icons (left to right):**
1. **Finder** — standard macOS Finder icon. Opens the Finder window.
2. **Photos** — gallery icon. Opens the Finder window with the Gallery sidebar tab selected (or focuses it if already open).
3. **DAW** — existing DAW icon. Opens the beat maker in a window.
4. **VCEEZY** — the ripple logo (`image-v90.png` aesthetic). Triggers the corruption/portal theme transition to dark mode.

**Behavior:**
- Glass pill background with backdrop blur (macOS Sonoma style)
- **Magnification on hover:** icons scale up as cursor approaches. Peak scale ~1.6x, falloff over ~120px. Uses `useMotionValue` + `useTransform` for distance calculation. The dock pill stretches to accommodate enlarged icons.
- **Bounce on click:** spring animation downward then back up
- **Active indicator:** small white dot below icons whose windows are currently open
- **Always visible** — no auto-hide
- **Delayed entrance:** dock appears 2 seconds after page load with a fadeUp + blur spring animation

**Refactor target:** Upgrade existing `MacOSDock.tsx` — it already has proximity-based scaling logic. Enhance to match true macOS magnification physics and update the icon set.

### 4. Finder Window

Opens when Finder is clicked in the dock. True macOS Finder design.

**Window chrome:**
- Traffic light buttons (red/yellow/green) top-left: close, minimize, maximize
- Title bar: back/forward arrows, "Desktop" title, search field top-right
- Reuses existing `MacOSWindow.tsx` for drag behavior and z-index stacking
- Opens with standard spring fadeUp animation (opacity, y, blur)

**Sidebar (~180px, left panel):**

Favourites:
- **Vceezy** — default view, shows the main folder grid
- **Gallery** — behind the scenes photos (placeholder "Coming Soon" state for now)
- **Merch** — password-gated merch store in macOS aesthetic

Active sidebar item highlighted with macOS-style blue/gray selection.

**Main content — Vceezy view (folder grid):**
- Blue macOS folder icons in a responsive grid (3-4 columns)
- Folders: What is VCEEZY, History, V1, V2, Liftoff, Lost Tapes, Team, Discord, X
- Discord and X show their actual brand icons instead of blue folders
- Clicking a folder opens a **separate content window** on top (not in-place navigation)
- Bottom bar: breadcrumb path (`iCloud Drive > Desktop`), item count (`9 items`)

**Main content — Gallery view:**
- Placeholder state: centered "Coming Soon" message
- Will be populated with behind-the-scenes photos later

**Main content — Merch view:**
- Same password gate flow as dark mode (password: `unemployment`, sessionStorage persistence)
- Once unlocked, same 6 product items in a grid:
  - VCEEZY TEE ($45), VCEEZY HOODIE ($85), VERCURY POSTER ($25), LOST TAPES VINYL ($35), VCEEZY CAP ($30), FREQUENCY STICKER PACK ($12)
- **macOS-styled cards:** light surface backgrounds (`#FFFFFF`), `rounded-2xl`, subtle shadow, Geist font
- Size selectors as pill buttons (rounded-full, border)
- "Notify Me" as a rounded macOS-style button
- "Coming Soon" disabled state for unavailable items
- Same notification feedback animation (2-second "registered" state)

### 5. Content Windows

When a folder is clicked in Finder, a new window opens on top.

**Structure:**
- Same `MacOSWindow` chrome: traffic lights, title bar showing section name
- Content is the existing `DesktopSections` component for that section
- Opens with spring fadeUp animation
- Draggable by title bar
- Each window stacks with incrementing z-index (existing logic)
- Escape key or red traffic light closes the window

**Folder-to-section mapping:**

| Folder | Window Content | Behavior |
|--------|---------------|----------|
| What is VCEEZY | AboutVceezySection | Opens window |
| History | HistorySection | Opens window |
| V1 | CollectionSection (V1 filter) | Opens window |
| V2 | CollectionSection (V2 filter) | Opens window |
| Liftoff | LiftoffSection | Opens window |
| Lost Tapes | LostTapesSection | Opens window |
| Team | TeamSection + CollaboratorsSection | Opens window |
| Discord | — | Opens `discord.gg` in new tab |
| X | — | Opens `x.com` in new tab |

---

## Mobile (iOS Experience)

### 1. Wallpaper
- Full-screen hero video, same as desktop

### 2. iOS Status Bar
- Cosmetic status bar at the top: time, wifi icon, battery icon
- Just for the vibe — not functional

### 3. Navbar
- Dark mode styling, sits below the status bar
- Same structure as desktop (logo, links, connect, hamburger)

### 4. iOS App Grid
- Rounded square app icons in a grid layout for all sections
- Icons: What is VCEEZY, History, V1, V2, Liftoff, Lost Tapes, Team, Discord, X, Merch
- Dock apps (Finder, Photos, DAW, VCEEZY) do NOT appear in the grid (matches real iOS behavior)
- Each icon has a label below it (iOS style)
- Tapping an app opens a **full-screen sheet** sliding up with the section content
- Back gesture or back button returns to the home screen
- Discord/X tap opens external links in new tab

### 5. iOS Dock
- Same 4 icons as desktop: Finder, Photos, DAW, VCEEZY logo
- Frosted glass pill at the bottom, fixed
- No magnification (touch device) — fixed size icons, tap only
- VCEEZY logo triggers the portal switch
- Finder opens a full-screen Finder sheet (sidebar becomes top tab bar: Vceezy | Gallery | Merch, folder grid below)

---

## What Stays (Reused)

- `MacOSWindow.tsx` — drag, traffic lights, z-index stacking, escape-to-close
- `DesktopSections.tsx` — all section content components (AboutVceezy, Collection, History, LostTapes, Liftoff, Team, Collaborators, PlayerPreview)
- Animation system — spring fadeUp + blur, stagger delays, hover lifts per CLAUDE.md spec
- Theme transition effects — matrix rain (light-to-dark), CRT turn-off (dark-to-light)
- Hero video asset
- Merch data (6 products, hardcoded array)
- Password gate logic (sessionStorage, `unemployment`)

## What Changes

| Component | Change |
|-----------|--------|
| `MacOSDesktop.tsx` | Strip desktop icon grid; full-viewport video; orchestrate Finder + dock + windows |
| `MacOSDock.tsx` | Upgrade to true macOS magnification physics; new icon set (Finder, Photos, DAW, VCEEZY); 2s delayed entrance; active dots |
| New: `FinderWindow.tsx` | Sidebar + folder grid + Gallery/Merch views; true Finder chrome |
| New: `MerchMacOS.tsx` | macOS-styled merch cards (light theme reskin of existing merch) |
| `Navbar.tsx` | Force dark mode styling when on light-mode homepage; remove theme toggle |
| `MacOSDesktop.tsx` (mobile) | Full rewrite to iOS experience: status bar, app grid, dock, full-screen sheets |

---

## Design Tokens (Light Mode — unchanged from CLAUDE.md)

- Background: `#FCFCFC`
- Surface: `#FFFFFF`
- Text primary: `#1A1A1A`
- Text secondary: `#6B6B6B`
- Borders: `rgba(0, 0, 0, 0.10)`
- Cards: `rounded-3xl`, shadow `0 1px 2px rgba(0,0,0,0.03)`
- Buttons: `rounded-full`
- All springs, no cubic-bezier
- fadeUp: `{ opacity: 0, y: 20, filter: "blur(4px)" }` with spring(100, 30)
- Stagger: `i * 0.08`

## Out of Scope

- Gallery content (photos to be provided later)
- Actual e-commerce integration for merch
- Changes to dark mode / terminal experience
- Changes to non-homepage routes
