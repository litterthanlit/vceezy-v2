# Light Mode macOS Rework — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the VCEEZY light mode homepage from a desktop-icon-grid into a true macOS experience — full-screen video wallpaper, authentic dock with magnification, Finder window with sidebar + folder grid, and an iOS-inspired mobile layout.

**Architecture:** Refactor existing components in place (Approach A). Strip `MacOSDesktop.tsx` of icon grid/scroll phase/wallpaper logic, make the hero video full-viewport, build a new `FinderWindow` component, upgrade `MacOSDock`, and add a macOS-styled merch view. Mobile section of `MacOSDesktop` becomes iOS-style with app grid and sheets.

**Tech Stack:** Next.js, React, Framer Motion, Tailwind CSS, Geist font family

---

## File Structure

| File | Action | Responsibility |
|------|--------|---------------|
| `src/components/desktop/MacOSDesktop.tsx` | Modify | Strip icon grid, scroll phases, wallpaper system. Full-screen video + orchestrate Finder/dock/windows. Mobile becomes iOS layout. |
| `src/components/desktop/MacOSDock.tsx` | Modify | New icon set (Finder, Photos, DAW, VCEEZY), true magnification physics, 2s delayed entrance, active dots |
| `src/components/desktop/FinderWindow.tsx` | Create | Sidebar (Vceezy/Gallery/Merch) + folder grid + Finder chrome |
| `src/components/desktop/MerchMacOS.tsx` | Create | macOS-styled merch cards — light theme reskin with password gate |
| `src/components/layout/Navbar.tsx` | Modify | Force dark mode styling on light-mode homepage, conditionally hide theme toggle |
| `src/components/desktop/MacOSWindow.tsx` | No change | Reused as-is for content windows |
| `src/components/desktop/DesktopSections.tsx` | No change | Section content reused as-is |

---

## Task 1: Upgrade MacOSDock — New Icons + Magnification + Delayed Entrance

**Files:**
- Modify: `src/components/desktop/MacOSDock.tsx`

- [ ] **Step 1: Replace DOCK_APPS array with new icon set**

Replace the entire `DOCK_APPS` constant and update the component props:

```tsx
const DOCK_APPS = [
  {
    id: "finder",
    label: "Finder",
    action: "open-finder" as const,
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        {/* macOS Finder face icon */}
        <rect width="32" height="32" rx="7" fill="url(#finder-grad)" />
        <defs>
          <linearGradient id="finder-grad" x1="0" y1="0" x2="0" y2="32">
            <stop offset="0%" stopColor="#5AC8FA" />
            <stop offset="100%" stopColor="#007AFF" />
          </linearGradient>
        </defs>
        {/* Finder face — two-tone */}
        <path d="M8 7h7v18H8a2 2 0 01-2-2V9a2 2 0 012-2z" fill="#4ABCF4" />
        <path d="M15 7h9a2 2 0 012 2v14a2 2 0 01-2 2h-9V7z" fill="#A8A8AC" />
        {/* Eyes */}
        <circle cx="11.5" cy="16" r="1.5" fill="white" />
        <circle cx="20.5" cy="16" r="1.5" fill="#333" />
        {/* Mouth */}
        <path d="M10 20.5c0 0 3 2 6 0s6 0 6 0" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "photos",
    label: "Photos",
    action: "open-photos" as const,
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="7" fill="white" />
        {/* Rainbow flower petals */}
        <circle cx="16" cy="11" r="4" fill="#FF5E57" fillOpacity="0.85" />
        <circle cx="20.3" cy="13.5" r="4" fill="#FFBD2E" fillOpacity="0.85" />
        <circle cx="19.3" cy="18.5" r="4" fill="#28C840" fillOpacity="0.85" />
        <circle cx="12.7" cy="18.5" r="4" fill="#5AC8FA" fillOpacity="0.85" />
        <circle cx="11.7" cy="13.5" r="4" fill="#A550D8" fillOpacity="0.85" />
        <circle cx="16" cy="15.5" r="2.5" fill="white" />
      </svg>
    ),
  },
  {
    id: "daw",
    label: "DAW",
    action: "open-daw" as const,
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="7" fill="#1A1A1A" />
        {/* 4x4 step grid */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={5 + col * 5.5}
              y={5 + row * 5.5}
              width={4.5}
              height={4.5}
              rx={1}
              fill={(row + col) % 3 === 0 ? "#85FF89" : "rgba(133,255,137,0.15)"}
            />
          ))
        )}
      </svg>
    ),
  },
  {
    id: "vceezy-portal",
    label: "VCEEZY",
    action: "portal" as const,
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="7" fill="white" />
        {/* Ripple logo — concentric arcs */}
        <path d="M16 10c-3.3 0-6 2.7-6 6s2.7 6 6 6" stroke="#1A1A1A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M16 7c-5 0-9 4-9 9s4 9 9 9" stroke="#1A1A1A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M16 10c3.3 0 6 2.7 6 6s-2.7 6-6 6" stroke="#1A1A1A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M16 7c5 0 9 4 9 9s-4 9-9 9" stroke="#1A1A1A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;
```

- [ ] **Step 2: Update DockIcon magnification physics for true macOS feel**

Update the distance transform ranges and spring config in the `DockIcon` component for wider magnification falloff:

```tsx
// In DockIcon component, replace the existing transform/spring lines:
const distance = useTransform(mouseX, (mx: number) => {
  if (mx < 0) return 300;
  const bounds = ref.current?.getBoundingClientRect();
  if (!bounds) return 300;
  return Math.abs(mx - (bounds.left + bounds.width / 2));
});

// True macOS magnification — peak 1.6x, smooth 120px falloff
const rawScale = useTransform(distance, [0, 60, 120, 200], [1.6, 1.3, 1.05, 1.0]);
const scale = useSpring(rawScale, { stiffness: 200, damping: 24, mass: 0.8 });
const size = useTransform(scale, (s: number) => s * 48);
```

- [ ] **Step 3: Update MacOSDock props and handler**

Replace the interface and component export:

```tsx
interface MacOSDockProps {
  onOpenFinder: () => void;
  onOpenPhotos: () => void;
  onOpenDAW: () => void;
  onPortalSwitch: () => void;
  activeWindows?: string[]; // IDs of windows currently open
}

export default function MacOSDock({ onOpenFinder, onOpenPhotos, onOpenDAW, onPortalSwitch, activeWindows = [] }: MacOSDockProps) {
  const mouseX = useMotionValue(-1);

  const handleClick = (app: (typeof DOCK_APPS)[number]) => {
    switch (app.action) {
      case "open-finder": onOpenFinder(); break;
      case "open-photos": onOpenPhotos(); break;
      case "open-daw": onOpenDAW(); break;
      case "portal": onPortalSwitch(); break;
    }
  };

  // Map app IDs to active state
  const isActive = (id: string) => {
    if (id === "finder") return activeWindows.includes("finder");
    if (id === "photos") return activeWindows.includes("photos");
    if (id === "daw") return activeWindows.includes("daw");
    return false;
  };

  return (
    <motion.div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-1.5 px-2.5 py-1.5"
      style={{
        borderRadius: "16px",
        background: "rgba(255,255,255,0.15)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        border: "1px solid rgba(255,255,255,0.25)",
        boxShadow: `
          0 0 0 0.5px rgba(0,0,0,0.04),
          0 8px 32px rgba(0,0,0,0.12),
          inset 0 1px 0 rgba(255,255,255,0.3)
        `,
      }}
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(-1)}
      initial={{ y: 80, opacity: 0, filter: "blur(4px)" }}
      animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30, delay: 2 }}
    >
      {DOCK_APPS.map((app) => (
        <DockIcon
          key={app.id}
          app={app}
          mouseX={mouseX}
          onClick={handleClick}
          active={isActive(app.id)}
        />
      ))}
    </motion.div>
  );
}
```

- [ ] **Step 4: Add active indicator dot to DockIcon**

Update the `DockIconProps` interface and the `DockIcon` component to show a dot below active apps:

```tsx
interface DockIconProps {
  app: (typeof DOCK_APPS)[number];
  mouseX: ReturnType<typeof useMotionValue<number>>;
  onClick: (app: (typeof DOCK_APPS)[number]) => void;
  active?: boolean;
}

function DockIcon({ app, mouseX, onClick, active = false }: DockIconProps) {
  // ... existing ref, state, distance, scale, size, handleClick ...

  return (
    <div className="flex flex-col items-center relative">
      {/* Tooltip on hover */}
      {hovered && (
        <motion.div
          className="absolute -top-10 px-3 py-1.5 rounded-md text-[11px] font-medium text-white whitespace-nowrap pointer-events-none"
          style={{
            background: "rgba(30,30,30,0.8)",
            backdropFilter: "blur(16px)",
            boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
          }}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        >
          {app.label}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45" style={{ background: "rgba(30,30,30,0.8)" }} />
        </motion.div>
      )}

      <motion.button
        ref={ref}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative cursor-pointer"
        style={{
          width: size,
          height: size,
          borderRadius: "22%",
        }}
        animate={bouncing ? {
          y: [0, -12, 0, -5, 0],
          transition: { duration: 0.4, ease: "easeInOut", times: [0, 0.25, 0.5, 0.75, 1] },
        } : {}}
        whileTap={{ scale: 0.92, transition: { duration: 0.1 } }}
      >
        <div className="w-full h-full flex items-center justify-center">
          {app.icon}
        </div>
      </motion.button>

      {/* Active indicator dot */}
      {active && (
        <motion.div
          className="w-1 h-1 rounded-full bg-white mt-0.5"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          style={{ boxShadow: "0 0 4px rgba(255,255,255,0.5)" }}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Remove the separator divider between first icon and rest**

Remove this from the render in MacOSDock:

```tsx
// DELETE this block from the .map():
{i === 0 && (
  <div className="w-px h-8 mx-1.5 bg-white/10 self-center" />
)}

// Replace with just:
<DockIcon key={app.id} app={app} mouseX={mouseX} onClick={handleClick} active={isActive(app.id)} />
```

- [ ] **Step 6: Verify dock renders correctly**

Run: `npx next dev` and check the dock in browser. Expected: 4 icons (Finder, Photos, DAW, VCEEZY), glass pill, magnification on hover, 2-second delayed entrance, active dots when windows are open.

- [ ] **Step 7: Commit**

```bash
git add src/components/desktop/MacOSDock.tsx
git commit -m "feat: upgrade dock — new icons, true macOS magnification, 2s delayed entrance"
```

---

## Task 2: Create FinderWindow Component

**Files:**
- Create: `src/components/desktop/FinderWindow.tsx`

- [ ] **Step 1: Create the FinderWindow component with sidebar and folder grid**

Create `src/components/desktop/FinderWindow.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Folder definitions for the Vceezy sidebar view
const FINDER_FOLDERS = [
  { id: "about-vceezy", label: "What is VCEEZY", type: "folder" as const },
  { id: "history", label: "History", type: "folder" as const },
  { id: "collection-v1", label: "V1", type: "folder" as const },
  { id: "collection-v2", label: "V2", type: "folder" as const },
  { id: "liftoff", label: "Liftoff", type: "folder" as const },
  { id: "lost-tapes", label: "Lost Tapes", type: "folder" as const },
  { id: "team", label: "Team", type: "folder" as const },
  { id: "discord", label: "Discord", type: "link" as const, href: "https://discord.gg/mTTGvTYKaQ" },
  { id: "x", label: "X", type: "link" as const, href: "https://x.com/VceezyNFT" },
];

type SidebarTab = "vceezy" | "gallery" | "merch";

// Blue macOS folder icon
function BlueFolderIcon() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <path d="M2 8a4 4 0 014-4h16l4 4h32a4 4 0 014 4v32a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" fill="#5AB2FF" />
      <path d="M2 14h60v30a4 4 0 01-4 4H6a4 4 0 01-4-4V14z" fill="#60BFFF" />
      <path d="M2 14h60v2H2z" fill="rgba(255,255,255,0.2)" />
    </svg>
  );
}

// Discord brand icon
function DiscordFolderIcon() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="8" y="4" width="48" height="44" rx="12" fill="#5865F2" />
      <path d="M40.1 16.5a20 20 0 00-5-1.6.08.08 0 00-.08.04c-.22.4-.46.9-.63 1.3a18.4 18.4 0 00-5.58 0 13 13 0 00-.64-1.3.08.08 0 00-.08-.04c-1.74.3-3.4.83-5 1.6a.07.07 0 00-.03.03C19.9 21.1 19 25.6 19.4 30.03a.09.09 0 00.03.06 20 20 0 006.1 3.08.08.08 0 00.08-.03c.47-.64.89-1.32 1.25-2.04a.08.08 0 00-.04-.11 13.2 13.2 0 01-1.9-.92.08.08 0 01-.01-.13c.13-.1.26-.2.38-.3a.07.07 0 01.08-.01c4 1.83 8.32 1.83 12.27 0a.07.07 0 01.08.01c.13.1.26.2.38.3a.08.08 0 01 0 .13c-.61.36-1.24.66-1.91.92a.08.08 0 00-.04.11c.37.72.79 1.4 1.25 2.04a.08.08 0 00.09.03 20 20 0 006.1-3.08.09.09 0 00.04-.06c.48-5.02-.82-9.38-3.43-13.25a.06.06 0 00-.03-.03zM25.6 28c-1.15 0-2.1-1.05-2.1-2.35s.93-2.35 2.1-2.35c1.18 0 2.12 1.07 2.1 2.35 0 1.3-.93 2.35-2.1 2.35zm7.73 0c-1.15 0-2.1-1.05-2.1-2.35s.93-2.35 2.1-2.35c1.18 0 2.12 1.07 2.1 2.35 0 1.3-.92 2.35-2.1 2.35z" fill="white" />
    </svg>
  );
}

// X brand icon
function XFolderIcon() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="8" y="4" width="48" height="44" rx="12" fill="#000" />
      <path d="M39.3 14h3.2l-7 8L44 38h-6.5l-5-6.6L26.5 38h-3.2l7.5-8.6L21 14h6.6l4.6 6L37.8 14h1.5zm-1.1 21.5h1.8L26.4 15.9h-1.9l13.7 19.6z" fill="white" />
    </svg>
  );
}

interface FinderWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onOpenFolder: (folderId: string) => void;
  onMouseDown: () => void;
  style?: React.CSSProperties;
  initialTab?: SidebarTab;
}

export default function FinderWindow({
  isOpen,
  onClose,
  onMinimize,
  onOpenFolder,
  onMouseDown,
  style,
  initialTab = "vceezy",
}: FinderWindowProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>(initialTab);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState("");

  // Sync tab when parent changes initialTab (e.g., Photos dock icon)
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Drag handling
  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest("input")) return;
    e.preventDefault();
    onMouseDown();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = pos.x;
    const origY = pos.y;

    const onMove = (ev: PointerEvent) => {
      setPos({ x: origX + (ev.clientX - startX), y: origY + (ev.clientY - startY) });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Reset position on open
  if (!isOpen) return null;

  const filteredFolders = searchQuery
    ? FINDER_FOLDERS.filter((f) => f.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : FINDER_FOLDERS;

  const handleFolderClick = (folder: (typeof FINDER_FOLDERS)[number]) => {
    if (folder.type === "link" && "href" in folder) {
      window.open(folder.href, "_blank", "noopener,noreferrer");
    } else {
      onOpenFolder(folder.id);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: style?.zIndex ?? 9995, ...style }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="relative overflow-hidden flex flex-col pointer-events-auto w-[90vw] max-w-[800px] h-[70vh] max-h-[560px] rounded-xl"
            onMouseDown={onMouseDown}
            style={{
              background: "#1E1E1E",
              boxShadow: "0 8px 40px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.08)",
              x: pos.x,
              y: pos.y,
            }}
            initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Title bar */}
            <div
              className="flex items-center shrink-0 h-12 px-3 cursor-grab active:cursor-grabbing select-none"
              style={{
                background: "rgba(40,40,40,0.95)",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
              }}
              onPointerDown={handleTitlePointerDown}
            >
              {/* Traffic lights */}
              <div className="flex items-center gap-2">
                <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer" />
                <button onClick={onMinimize} className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 transition-all cursor-pointer" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
              </div>

              {/* Back/Forward arrows */}
              <div className="flex items-center gap-1 ml-4">
                <button className="p-1 text-white/30 cursor-default">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button className="p-1 text-white/30 cursor-default">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M4.5 2.5L8 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              {/* Title */}
              <span className="flex-1 text-center text-[13px] font-medium text-white/70 pointer-events-none">
                Desktop
              </span>

              {/* Search */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-32 h-6 pl-6 pr-2 rounded-md text-[12px] text-white/80 placeholder-white/30 bg-white/10 border border-white/10 outline-none focus:border-white/20 focus:bg-white/15 transition-all"
                />
                <svg className="absolute left-1.5 top-1/2 -translate-y-1/2 text-white/30" width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="5" cy="5" r="3.5" stroke="currentColor" strokeWidth="1.2" />
                  <line x1="7.5" y1="7.5" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Body */}
            <div className="flex flex-1 overflow-hidden">
              {/* Sidebar */}
              <div
                className="w-[180px] shrink-0 py-3 px-2 overflow-y-auto"
                style={{
                  background: "rgba(30,30,30,0.95)",
                  borderRight: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <div className="text-[10px] font-medium text-white/30 uppercase tracking-wider px-2 mb-1.5">
                  Favourites
                </div>
                {(["vceezy", "gallery", "merch"] as SidebarTab[]).map((tab) => {
                  const labels: Record<SidebarTab, string> = { vceezy: "Vceezy", gallery: "Gallery", merch: "Merch" };
                  const icons: Record<SidebarTab, React.ReactNode> = {
                    vceezy: (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <rect width="14" height="14" rx="3" fill={activeTab === tab ? "#0A84FF" : "#6B6B6B"} />
                        <path d="M3 4h3l2 6h3" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    ),
                    gallery: (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <rect width="14" height="14" rx="3" fill={activeTab === tab ? "#0A84FF" : "#6B6B6B"} />
                        <rect x="3" y="3" width="3.5" height="3.5" rx="0.5" fill="white" fillOpacity="0.8" />
                        <rect x="7.5" y="3" width="3.5" height="3.5" rx="0.5" fill="white" fillOpacity="0.6" />
                        <rect x="3" y="7.5" width="3.5" height="3.5" rx="0.5" fill="white" fillOpacity="0.6" />
                        <rect x="7.5" y="7.5" width="3.5" height="3.5" rx="0.5" fill="white" fillOpacity="0.4" />
                      </svg>
                    ),
                    merch: (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <rect width="14" height="14" rx="3" fill={activeTab === tab ? "#0A84FF" : "#6B6B6B"} />
                        <path d="M4 5h6v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5z" stroke="white" strokeWidth="1" fill="none" />
                        <path d="M5.5 5V4a1.5 1.5 0 013 0v1" stroke="white" strokeWidth="1" fill="none" />
                      </svg>
                    ),
                  };

                  return (
                    <button
                      key={tab}
                      onClick={() => { setActiveTab(tab); setSearchQuery(""); }}
                      className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-[13px] transition-colors cursor-pointer ${
                        activeTab === tab
                          ? "bg-white/10 text-white"
                          : "text-white/60 hover:bg-white/5 hover:text-white/80"
                      }`}
                    >
                      {icons[tab]}
                      {labels[tab]}
                    </button>
                  );
                })}
              </div>

              {/* Main content */}
              <div className="flex-1 flex flex-col overflow-hidden" style={{ background: "#2A2A2A" }}>
                {/* Content area */}
                <div className="flex-1 overflow-y-auto p-4">
                  {activeTab === "vceezy" && (
                    <>
                      <div className="text-[11px] text-white/30 font-medium mb-3 px-1">Folders</div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1">
                        {filteredFolders.map((folder) => (
                          <button
                            key={folder.id}
                            onClick={() => handleFolderClick(folder)}
                            className="flex flex-col items-center gap-1 p-3 rounded-lg hover:bg-white/5 transition-colors cursor-pointer group"
                          >
                            <div className="w-16 h-[52px] flex items-center justify-center">
                              {folder.id === "discord" ? (
                                <DiscordFolderIcon />
                              ) : folder.id === "x" ? (
                                <XFolderIcon />
                              ) : (
                                <BlueFolderIcon />
                              )}
                            </div>
                            <span className="text-[11px] text-white/70 text-center leading-tight max-w-[80px] group-hover:text-white/90 transition-colors">
                              {folder.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {activeTab === "gallery" && (
                    <div className="flex-1 flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-white/20 text-4xl mb-3">📷</div>
                        <p className="text-white/40 text-sm">Coming Soon</p>
                        <p className="text-white/20 text-xs mt-1">Behind the scenes photos</p>
                      </div>
                    </div>
                  )}

                  {activeTab === "merch" && (
                    <div className="text-white/40 text-sm text-center py-8">
                      {/* MerchMacOS will be rendered here in Task 3 */}
                      Merch loading...
                    </div>
                  )}
                </div>

                {/* Bottom bar */}
                {activeTab === "vceezy" && (
                  <div
                    className="shrink-0 flex items-center justify-between px-4 py-1.5 text-[11px] text-white/30"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
                  >
                    <span>iCloud Drive &gt; Desktop</span>
                    <span>{filteredFolders.length} items</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Verify FinderWindow renders correctly**

Import and render `FinderWindow` temporarily from `MacOSDesktop` to verify it works. Check: sidebar navigation, folder grid, search filter, drag, traffic lights, Discord/X open external links.

- [ ] **Step 3: Commit**

```bash
git add src/components/desktop/FinderWindow.tsx
git commit -m "feat: add FinderWindow — sidebar, folder grid, search, Finder chrome"
```

---

## Task 3: Create MerchMacOS Component

**Files:**
- Create: `src/components/desktop/MerchMacOS.tsx`

- [ ] **Step 1: Create the macOS-styled merch component with password gate**

Create `src/components/desktop/MerchMacOS.tsx`:

```tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

const MERCH_ITEMS = [
  { name: "VCEEZY TEE", price: "$45", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VCEEZY HOODIE", price: "$85", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VERCURY POSTER", price: "$25", sizes: null, available: true },
  { name: "LOST TAPES VINYL", price: "$35", sizes: null, available: false },
  { name: "VCEEZY CAP", price: "$30", sizes: ["ONE SIZE"], available: true },
  { name: "FREQUENCY STICKER PACK", price: "$12", sizes: null, available: true },
];

function MerchCardMacOS({ name, price, sizes, available }: {
  name: string;
  price: string;
  sizes: string[] | null;
  available: boolean;
}) {
  const [selectedSize, setSelectedSize] = useState<string | null>(sizes ? sizes[0] : null);
  const [notified, setNotified] = useState(false);

  const handleNotify = () => {
    setNotified(true);
    setTimeout(() => setNotified(false), 2000);
  };

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "#3A3A3A",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Product image placeholder */}
      <div className="aspect-square flex items-center justify-center" style={{ background: "#333" }}>
        <span className="text-[13px] font-medium text-white/30 uppercase tracking-wider text-center px-4">
          {name}
        </span>
      </div>

      <div className="p-4">
        {/* Product name */}
        <h3 className="text-[13px] font-medium text-white/90 mb-0.5">{name}</h3>
        <p className="text-[13px] text-white/50 mb-3">{price}</p>

        {/* Size selector */}
        {sizes && (
          <div className="flex gap-1.5 mb-3">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                  selectedSize === size
                    ? "border-white/40 text-white bg-white/10"
                    : "border-white/10 text-white/40 hover:border-white/20 hover:text-white/60"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        )}

        {/* Action button */}
        {available ? (
          <button
            type="button"
            onClick={handleNotify}
            disabled={notified}
            className="w-full text-[12px] font-medium py-2 rounded-full transition-all cursor-pointer"
            style={{
              background: notified ? "rgba(133,255,137,0.15)" : "rgba(255,255,255,0.1)",
              color: notified ? "#85FF89" : "rgba(255,255,255,0.7)",
              border: "1px solid " + (notified ? "rgba(133,255,137,0.3)" : "rgba(255,255,255,0.1)"),
            }}
          >
            {notified ? "Notification Registered" : "Notify Me"}
          </button>
        ) : (
          <div
            className="w-full text-[12px] font-medium py-2 rounded-full text-center"
            style={{
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.25)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            Coming Soon
          </div>
        )}
      </div>
    </div>
  );
}

export default function MerchMacOS() {
  const [hasAccess, setHasAccess] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [granted, setGranted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem("vceezy-merch-access") === "true") {
      setHasAccess(true);
    } else {
      inputRef.current?.focus();
    }
  }, []);

  const handleSubmit = () => {
    if (password === "unemployment") {
      setError(false);
      setGranted(true);
      sessionStorage.setItem("vceezy-merch-access", "true");
      setTimeout(() => setHasAccess(true), 800);
    } else {
      setError(true);
      setPassword("");
    }
  };

  // Password gate
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="w-full max-w-xs space-y-3 text-center">
          <div className="text-white/20 text-3xl mb-2">🔒</div>
          <p className="text-[13px] text-white/50">Restricted area. Enter access code.</p>
          {!granted && (
            <div className="flex items-center gap-2 mt-3">
              <input
                ref={inputRef}
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(false); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSubmit(); } }}
                placeholder="Access code"
                className="flex-1 h-8 px-3 rounded-lg text-[13px] text-white/80 placeholder-white/20 bg-white/5 border border-white/10 outline-none focus:border-white/25 transition-all"
                autoComplete="off"
              />
              <button
                onClick={handleSubmit}
                className="h-8 px-4 rounded-lg text-[12px] font-medium text-white/70 bg-white/10 border border-white/10 hover:bg-white/15 transition-colors cursor-pointer"
              >
                Enter
              </button>
            </div>
          )}
          {error && <p className="text-[12px] text-red-400">Access denied.</p>}
          {granted && (
            <motion.p
              className="text-[12px] text-green-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              Access granted. Loading...
            </motion.p>
          )}
        </div>
      </div>
    );
  }

  // Merch store
  return (
    <div>
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-[14px] font-medium text-white/80">VCEEZY Merch</h2>
        <span className="text-[11px] text-white/30">Restricted Access</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {MERCH_ITEMS.map((item) => (
          <MerchCardMacOS key={item.name} {...item} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Integrate MerchMacOS into FinderWindow**

In `src/components/desktop/FinderWindow.tsx`, replace the merch placeholder:

```tsx
// Add import at top:
import MerchMacOS from "./MerchMacOS";

// Replace the merch tab content:
{activeTab === "merch" && (
  <MerchMacOS />
)}
```

- [ ] **Step 3: Verify merch works inside Finder**

Check: password gate appears, enter "unemployment", merch grid renders with macOS-styled cards, size selectors work, notify button works.

- [ ] **Step 4: Commit**

```bash
git add src/components/desktop/MerchMacOS.tsx src/components/desktop/FinderWindow.tsx
git commit -m "feat: add macOS-styled merch store inside Finder with password gate"
```

---

## Task 4: Rewrite MacOSDesktop — Full-Screen Video + New Orchestration

**Files:**
- Modify: `src/components/desktop/MacOSDesktop.tsx`

This is the biggest task. We strip the icon grid, scroll phases, wallpaper system, context menus, spotlight, menu bar, PiP video, boot screen, and old dock — replacing with full-screen video + new Finder + new dock.

- [ ] **Step 1: Strip imports and remove unused components**

Remove these imports and their usages:
- `ScrollVideoHero`
- `MacOSMenuBar`
- `CursorDither`
- `BootScreen`
- `ThemeToggle`
- `DesktopContextMenu`, `ContextMenuItem`
- `WallpaperSelector`, `WALLPAPERS`, `WallpaperKey`, `WALLPAPER_STORAGE_KEY`
- `SpotlightSearch`
- `DesktopInstrument`
- `VceezyLogo`

Remove these components from the file:
- `DocumentIcon`, `CassetteIcon`, `LiftoffIcon`, `KeyboardIcon`, `DAWIcon`, `GalleryIcon`, `NFTIcon`, `HistoryIcon`, `SocialsIcon`
- `getIconContent`, `DesktopIcon`
- `desktopBackgroundStyle`
- `ICON_POSITIONS`, `ICON_POSITIONS_KEY`, `ITEM_DESCRIPTIONS`
- `OnboardingHint`
- The old `Dock` component (near bottom of file)
- `DOCK_ICONS` record

Keep:
- `DESKTOP_ITEMS` (rename to reference only — will be removed in next step)
- `APP_TITLES`
- `APP_CONTENT`
- The `openApp`, `closeApp`, `focusWindow`, `minimizeApp` logic
- `MacOSWindow` import
- `DesktopDAW` import (opened from dock now)

- [ ] **Step 2: Rewrite the MacOSDesktop component**

Replace the `export default function MacOSDesktop()` with:

```tsx
import MacOSDock from "./MacOSDock";
import MacOSWindow from "./MacOSWindow";
import FinderWindow from "./FinderWindow";
import DesktopDAW from "./DesktopDAW";
import { runThemeTransition } from "@/lib/theme-transition";
import {
  AboutVceezySection,
  CollectionV1Section,
  CollectionV2Section,
  HistorySection,
  LostTapesSection,
  LiftoffSection,
  AboutVcenteSection,
  TeamSection,
  CollaboratorsSection,
} from "./DesktopSections";

const APP_TITLES: Record<string, string> = {
  "about-vceezy": "What is VCEEZY",
  history: "History",
  "collection-v1": "V1 Collection",
  "collection-v2": "V2 Collection",
  liftoff: "The Liftoff",
  "lost-tapes": "Lost Tapes",
  about: "VCENTE!",
  team: "Team",
};

const APP_CONTENT: Record<string, React.ReactNode> = {
  "about-vceezy": <AboutVceezySection />,
  history: <HistorySection />,
  "collection-v1": <CollectionV1Section />,
  "collection-v2": <CollectionV2Section />,
  liftoff: <LiftoffSection />,
  "lost-tapes": <LostTapesSection />,
  about: <AboutVcenteSection />,
  team: (
    <div className="space-y-12">
      <TeamSection />
      <CollaboratorsSection />
    </div>
  ),
};

export default function MacOSDesktop() {
  const router = useRouter();
  const [openWindows, setOpenWindows] = useState<string[]>([]);
  const [windowOrder, setWindowOrder] = useState<string[]>([]);
  const [minimizedWindows, setMinimizedWindows] = useState<Set<string>>(new Set());
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderTab, setFinderTab] = useState<"vceezy" | "gallery" | "merch">("vceezy");
  const [dawOpen, setDawOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const openApp = useCallback((id: string) => {
    setOpenWindows((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setWindowOrder((prev) => [...prev.filter((w) => w !== id), id]);
    setMinimizedWindows((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }, []);

  const closeApp = useCallback((id: string) => {
    setOpenWindows((prev) => prev.filter((w) => w !== id));
    setWindowOrder((prev) => prev.filter((w) => w !== id));
  }, []);

  const focusWindow = useCallback((id: string) => {
    setWindowOrder((prev) => [...prev.filter((w) => w !== id), id]);
    setMinimizedWindows((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }, []);

  const minimizeApp = useCallback((id: string) => {
    setMinimizedWindows((prev) => new Set([...prev, id]));
  }, []);

  const handleOpenFinder = useCallback(() => {
    setFinderOpen(true);
    setFinderTab("vceezy");
  }, []);

  const handleOpenPhotos = useCallback(() => {
    setFinderOpen(true);
    setFinderTab("gallery");
  }, []);

  const handleOpenDAW = useCallback(() => {
    setDawOpen(true);
  }, []);

  const handlePortalSwitch = useCallback(() => {
    runThemeTransition("dark");
  }, []);

  const handleOpenFolder = useCallback((folderId: string) => {
    openApp(folderId);
  }, [openApp]);

  // Active windows for dock indicator
  const activeWindows = [
    ...(finderOpen ? ["finder"] : []),
    ...(dawOpen ? ["daw"] : []),
  ];

  if (isMobile) {
    return <MobileIOS
      onOpenFolder={handleOpenFolder}
      onOpenFinder={handleOpenFinder}
      onOpenPhotos={handleOpenPhotos}
      onOpenDAW={handleOpenDAW}
      onPortalSwitch={handlePortalSwitch}
    />;
  }

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Full-screen video wallpaper */}
      <video
        src="/media/vceezy-hero.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ zIndex: 0 }}
      />

      {/* Finder window */}
      <FinderWindow
        isOpen={finderOpen}
        onClose={() => setFinderOpen(false)}
        onMinimize={() => setFinderOpen(false)}
        onOpenFolder={handleOpenFolder}
        onMouseDown={() => {}}
        style={{ zIndex: finderOpen ? 9993 : 0 }}
        initialTab={finderTab}
      />

      {/* Content windows from folders */}
      <AnimatePresence>
        {openWindows.map((id) => (
          <MacOSWindow
            key={id}
            title={APP_TITLES[id] || ""}
            isOpen={true}
            onClose={() => closeApp(id)}
            style={{ zIndex: 9995 + windowOrder.indexOf(id) }}
            onMouseDown={() => focusWindow(id)}
            minimized={minimizedWindows.has(id)}
            onMinimize={() => minimizeApp(id)}
          >
            {APP_CONTENT[id]}
          </MacOSWindow>
        ))}
      </AnimatePresence>

      {/* DAW */}
      <DesktopDAW isOpen={dawOpen} onClose={() => setDawOpen(false)} />

      {/* Dock */}
      <MacOSDock
        onOpenFinder={handleOpenFinder}
        onOpenPhotos={handleOpenPhotos}
        onOpenDAW={handleOpenDAW}
        onPortalSwitch={handlePortalSwitch}
        activeWindows={activeWindows}
      />
    </div>
  );
}
```

- [ ] **Step 3: Add MobileIOS placeholder component at bottom of file**

Add a placeholder at the bottom of `MacOSDesktop.tsx` (full implementation in Task 6):

```tsx
function MobileIOS({
  onOpenFolder,
  onOpenFinder,
  onOpenPhotos,
  onOpenDAW,
  onPortalSwitch,
}: {
  onOpenFolder: (id: string) => void;
  onOpenFinder: () => void;
  onOpenPhotos: () => void;
  onOpenDAW: () => void;
  onPortalSwitch: () => void;
}) {
  return (
    <div className="fixed inset-0 overflow-hidden">
      <video
        src="/media/vceezy-hero-mobile.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="relative z-10 flex items-center justify-center h-full">
        <p className="text-white/50 text-sm">iOS experience — building...</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify desktop experience works**

Run `npx next dev`. Check: full-screen video plays, dock appears after 2s, clicking Finder opens FinderWindow, clicking a folder opens a content window on top, DAW opens from dock, VCEEZY icon triggers theme transition.

- [ ] **Step 5: Commit**

```bash
git add src/components/desktop/MacOSDesktop.tsx
git commit -m "feat: rewrite MacOSDesktop — full-screen video, Finder, new dock orchestration"
```

---

## Task 5: Update Navbar — Dark Mode on Homepage + Conditional Theme Toggle

**Files:**
- Modify: `src/components/layout/Navbar.tsx`

- [ ] **Step 1: Force dark mode styling on light-mode homepage**

In `Navbar.tsx`, add a `forceDark` flag and apply dark styles:

```tsx
// After the existing isDark and isHome declarations (line ~23):
const isHome = pathname === "/";

// Add: force dark styling on light-mode homepage
const forceDark = isHome && !isDark;
const visualDark = isDark || forceDark;
```

- [ ] **Step 2: Update navbar classes to use visualDark**

Replace the `cn()` call on the `<motion.nav>` element:

```tsx
className={cn(
  "fixed top-0 left-0 right-0 z-[9999]",
  "pt-[env(safe-area-inset-top)]",
  visualDark
    ? "bg-[#0c0c0f]/85 backdrop-blur-xl border-b border-white/10"
    : "bg-bg/85 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,0.04)] border-b border-transparent",
)}
```

- [ ] **Step 3: Update text colors and elements to use visualDark**

Update the logo section:

```tsx
{/* Brand */}
<Link href="/" className="flex items-center group">
  {visualDark ? (
    <img src="/images/vceezy-nav-logo-og.svg" alt="VCEEZY" className="h-5 w-auto" />
  ) : (
    <VceezyLogo className="text-text-primary" />
  )}
</Link>
```

Update nav links to use `visualDark`:

```tsx
{NAV_LINKS.map(({ label, darkLabel, href }) => {
  const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
  return (
    <Link
      key={href}
      href={href}
      className={cn(
        "relative text-[13px] tracking-normal transition-colors duration-150",
        visualDark ? "text-sm uppercase tracking-[2px]" : "",
        isActive
          ? visualDark ? "text-white/70 font-normal" : "text-text-primary font-medium"
          : visualDark ? "text-white/40 hover:text-white/70 font-normal" : "text-text-muted hover:text-text-primary font-normal",
      )}
    >
      {visualDark && darkLabel ? darkLabel : label}
    </Link>
  );
})}
```

- [ ] **Step 4: Conditionally hide theme toggle on homepage**

Replace the ThemeToggle rendering:

```tsx
{/* Theme toggle — hidden on homepage (portal switch is in the dock) */}
{!isHome && <ThemeToggle />}
```

- [ ] **Step 5: Update hamburger icon for visualDark**

```tsx
<button
  type="button"
  aria-label="Toggle menu"
  aria-expanded={menuOpen}
  onClick={() => setMenuOpen((prev) => !prev)}
  className={cn(
    "md:hidden p-2.5 rounded-lg transition-colors duration-150",
    visualDark
      ? "text-white/50 hover:text-white/80"
      : "text-text-secondary hover:text-text-primary hover:bg-accent-soft",
  )}
>
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
    {menuOpen ? (
      <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    ) : (
      <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    )}
  </svg>
</button>
```

- [ ] **Step 6: Update mobile dropdown for visualDark**

```tsx
{menuOpen && (
  <div
    className={cn(
      "md:hidden flex flex-col",
      visualDark
        ? "mx-3 mb-3 rounded-xl bg-[#1a1a1a]/90 backdrop-blur-xl border border-white/10 px-4 py-3 gap-1"
        : "mx-3 mb-3 rounded-[--radius-panel] shadow-[--shadow-dropdown] bg-surface border border-border px-4 py-3 gap-1",
    )}
  >
    {NAV_LINKS.map(({ label, darkLabel, href }) => {
      const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
      return (
        <Link
          key={href}
          href={href}
          onClick={() => setMenuOpen(false)}
          className={cn(
            "flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150",
            isActive
              ? visualDark ? "bg-white/10 text-white/80 font-medium" : "bg-accent-soft text-text-primary font-medium"
              : visualDark ? "text-white/50 hover:bg-white/5 hover:text-white/80" : "text-text-secondary hover:bg-accent-soft hover:text-text-primary",
          )}
        >
          {visualDark && darkLabel ? darkLabel : label}
        </Link>
      );
    })}
  </div>
)}
```

- [ ] **Step 7: Update navbar visibility logic for new desktop**

The current logic hides the navbar when `desktop-active` class is on the body. Since we no longer use scroll phases, the navbar should always be visible on the homepage. Replace the scroll/visibility logic:

```tsx
// Replace the navVisible state initialization and scroll effect:
const [navVisible, setNavVisible] = useState(true);

useEffect(() => {
  if (isHome) {
    // On homepage, navbar is always visible (no scroll phase)
    setNavVisible(true);
    return;
  }

  // On other pages, show/hide on scroll
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 5) {
      setNavVisible(y < lastY || y < 10);
      lastY = y;
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}, [isHome]);
```

- [ ] **Step 8: Verify navbar**

Check: on homepage in light mode, navbar has dark glass styling, white text, theme toggle hidden. On `/collection` in light mode, navbar is normal light style with theme toggle visible. On any page in dark mode, navbar is dark as before.

- [ ] **Step 9: Commit**

```bash
git add src/components/layout/Navbar.tsx
git commit -m "feat: navbar dark mode on homepage, hide theme toggle when dock has portal switch"
```

---

## Task 6: Build Mobile iOS Experience

**Files:**
- Modify: `src/components/desktop/MacOSDesktop.tsx` (the `MobileIOS` component)

- [ ] **Step 1: Implement the full MobileIOS component**

Replace the `MobileIOS` placeholder with the full implementation:

```tsx
function MobileIOS({
  onOpenFolder,
  onOpenFinder,
  onOpenPhotos,
  onOpenDAW,
  onPortalSwitch,
}: {
  onOpenFolder: (id: string) => void;
  onOpenFinder: () => void;
  onOpenPhotos: () => void;
  onOpenDAW: () => void;
  onPortalSwitch: () => void;
}) {
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderTab, setFinderTab] = useState<"vceezy" | "gallery" | "merch">("vceezy");

  // App grid icons — excludes dock apps (Finder, Photos, DAW, VCEEZY)
  const APP_GRID = [
    { id: "about-vceezy", label: "What is\nVCEEZY", color: "#5AB2FF" },
    { id: "history", label: "History", color: "#F5A623" },
    { id: "collection-v1", label: "V1", color: "#7ED321" },
    { id: "collection-v2", label: "V2", color: "#9B59B6" },
    { id: "liftoff", label: "Liftoff", color: "#E74C3C" },
    { id: "lost-tapes", label: "Lost\nTapes", color: "#1ABC9C" },
    { id: "team", label: "Team", color: "#EF4444" },
    { id: "discord", label: "Discord", color: "#5865F2", href: "https://discord.gg/mTTGvTYKaQ" },
    { id: "x", label: "X", color: "#000000", href: "https://x.com/VceezyNFT" },
    { id: "merch", label: "Merch", color: "#1A1A1A" },
  ];

  const handleAppTap = (app: (typeof APP_GRID)[number]) => {
    if ("href" in app && app.href) {
      window.open(app.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (app.id === "merch") {
      setFinderOpen(true);
      setFinderTab("merch");
      return;
    }
    setActiveSheet(app.id);
  };

  const currentTime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Video wallpaper */}
      <video
        src="/media/vceezy-hero-mobile.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* iOS Status Bar — cosmetic */}
      <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-6 pt-[env(safe-area-inset-top)] h-12">
        <span className="text-white text-[14px] font-medium">{currentTime}</span>
        <div className="flex items-center gap-1.5">
          {/* Signal */}
          <svg width="16" height="12" viewBox="0 0 16 12" fill="white" fillOpacity="0.8">
            <rect x="0" y="8" width="3" height="4" rx="0.5" />
            <rect x="4.5" y="5" width="3" height="7" rx="0.5" />
            <rect x="9" y="2" width="3" height="10" rx="0.5" />
            <rect x="13.5" y="0" width="2.5" height="12" rx="0.5" />
          </svg>
          {/* WiFi */}
          <svg width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="white" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round">
            <path d="M1 4c3.3-3.3 8.7-3.3 12 0" />
            <path d="M3.5 6.5c1.9-1.9 5.1-1.9 7 0" />
            <circle cx="7" cy="10" r="1" fill="white" fillOpacity="0.8" stroke="none" />
          </svg>
          {/* Battery */}
          <svg width="22" height="12" viewBox="0 0 22 12" fill="none">
            <rect x="0.5" y="0.5" width="18" height="11" rx="2" stroke="white" strokeOpacity="0.8" />
            <rect x="2" y="2" width="14" height="8" rx="1" fill="white" fillOpacity="0.8" />
            <rect x="19.5" y="3.5" width="2" height="5" rx="0.5" fill="white" fillOpacity="0.8" />
          </svg>
        </div>
      </div>

      {/* App Grid */}
      <div className="relative z-10 pt-20 px-6 pb-28">
        <div className="grid grid-cols-4 gap-y-6 gap-x-4 max-w-sm mx-auto">
          {APP_GRID.map((app, i) => (
            <motion.button
              key={app.id}
              onClick={() => handleAppTap(app)}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
            >
              <div
                className="w-14 h-14 rounded-[16px] flex items-center justify-center"
                style={{
                  background: app.color,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                }}
              >
                <span className="text-white text-[10px] font-bold uppercase tracking-wider">
                  {app.id === "discord" ? "DC" : app.id === "x" ? "X" : app.label.replace("\n", "").slice(0, 2)}
                </span>
              </div>
              <span className="text-white text-[10px] text-center leading-tight whitespace-pre-line" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}>
                {app.label}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* iOS Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
        <motion.div
          className="flex items-center gap-4 px-5 py-2.5 rounded-[24px]"
          style={{
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(40px)",
            WebkitBackdropFilter: "blur(40px)",
            border: "1px solid rgba(255,255,255,0.2)",
          }}
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 30, delay: 2 }}
        >
          {[
            { id: "finder", label: "Finder", color: "#007AFF", onClick: () => { setFinderOpen(true); setFinderTab("vceezy"); } },
            { id: "photos", label: "Photos", color: "#FF375F", onClick: () => { setFinderOpen(true); setFinderTab("gallery"); } },
            { id: "daw", label: "DAW", color: "#1A1A1A", onClick: onOpenDAW },
            { id: "vceezy", label: "VCEEZY", color: "#FFFFFF", onClick: onPortalSwitch },
          ].map((item) => (
            <button
              key={item.id}
              onClick={item.onClick}
              className="w-12 h-12 rounded-[14px] flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              style={{
                background: item.color,
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              }}
            >
              <span className={`text-[10px] font-bold uppercase ${item.color === "#FFFFFF" ? "text-black" : "text-white"}`}>
                {item.id === "vceezy" ? "V" : item.label.slice(0, 2)}
              </span>
            </button>
          ))}
        </motion.div>
      </div>

      {/* Content Sheets */}
      <AnimatePresence>
        {activeSheet && APP_CONTENT[activeSheet] && (
          <motion.div
            className="fixed inset-0 z-[9999] bg-[--color-bg] overflow-y-auto"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="sticky top-0 z-10 flex items-center h-12 px-4 bg-[--color-bg]/90 backdrop-blur-xl border-b border-black/[0.04]">
              <button
                onClick={() => setActiveSheet(null)}
                className="flex items-center gap-1 text-[14px] text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors cursor-pointer"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back
              </button>
              <span className="flex-1 text-center text-[14px] font-medium text-[--color-text-primary]">
                {APP_TITLES[activeSheet] || ""}
              </span>
              <div className="w-12" /> {/* Spacer for centering */}
            </div>
            <div className="px-4 py-6">
              {APP_CONTENT[activeSheet]}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Finder Sheet (for Merch / Gallery access) */}
      <AnimatePresence>
        {finderOpen && (
          <motion.div
            className="fixed inset-0 z-[9998] overflow-hidden"
            style={{ background: "#1E1E1E" }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div className="flex items-center h-12 px-4 border-b border-white/10">
              <button
                onClick={() => setFinderOpen(false)}
                className="text-[14px] text-white/50 hover:text-white/80 transition-colors cursor-pointer"
              >
                Done
              </button>
              <span className="flex-1 text-center text-[14px] font-medium text-white/80">Finder</span>
              <div className="w-12" />
            </div>

            {/* Tab bar */}
            <div className="flex border-b border-white/10">
              {(["vceezy", "gallery", "merch"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFinderTab(tab)}
                  className={`flex-1 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    finderTab === tab ? "text-white border-b-2 border-white" : "text-white/40"
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {finderTab === "vceezy" && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "about-vceezy", label: "What is VCEEZY" },
                    { id: "history", label: "History" },
                    { id: "collection-v1", label: "V1" },
                    { id: "collection-v2", label: "V2" },
                    { id: "liftoff", label: "Liftoff" },
                    { id: "lost-tapes", label: "Lost Tapes" },
                    { id: "team", label: "Team" },
                  ].map((folder) => (
                    <button
                      key={folder.id}
                      onClick={() => { setFinderOpen(false); setActiveSheet(folder.id); }}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <svg width="48" height="40" viewBox="0 0 64 52" fill="none">
                        <path d="M2 8a4 4 0 014-4h16l4 4h32a4 4 0 014 4v32a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" fill="#5AB2FF" />
                        <path d="M2 14h60v30a4 4 0 01-4 4H6a4 4 0 01-4-4V14z" fill="#60BFFF" />
                      </svg>
                      <span className="text-[11px] text-white/60 text-center leading-tight">{folder.label}</span>
                    </button>
                  ))}
                </div>
              )}
              {finderTab === "gallery" && (
                <div className="flex items-center justify-center py-16">
                  <div className="text-center">
                    <div className="text-white/20 text-3xl mb-2">📷</div>
                    <p className="text-white/40 text-sm">Coming Soon</p>
                  </div>
                </div>
              )}
              {finderTab === "merch" && (
                <MerchMacOS />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

Note: Add `import MerchMacOS from "./MerchMacOS";` at the top of the file if not already imported.

- [ ] **Step 2: Ensure MobileIOS has access to the activeSheet state and APP_CONTENT/APP_TITLES**

Since `MobileIOS` is defined in the same file as `MacOSDesktop`, it already has access to `APP_CONTENT` and `APP_TITLES` defined at the module level. The `activeSheet` state is internal to `MobileIOS`. Verify the `useState` import at the top includes `useState`.

- [ ] **Step 3: Verify mobile experience**

Open dev tools, resize to mobile (< 768px). Check: video wallpaper, iOS status bar, app grid with staggered entrance, dock at bottom with 2s delay, tap app opens full-screen sheet, back button returns, Merch opens Finder sheet with password gate.

- [ ] **Step 4: Commit**

```bash
git add src/components/desktop/MacOSDesktop.tsx
git commit -m "feat: iOS mobile experience — app grid, status bar, dock, full-screen sheets"
```

---

## Task 7: Integration Testing + Polish

**Files:**
- May touch any of the above files for fixes

- [ ] **Step 1: Test full desktop flow**

1. Load homepage in light mode
2. Verify full-screen video plays
3. Verify navbar is dark-styled with no theme toggle
4. Wait 2s, verify dock appears
5. Click Finder — Finder window opens with folder grid
6. Click "What is VCEEZY" folder — content window opens on top
7. Close content window, verify Finder is still behind it
8. Click Photos in dock — Finder opens with Gallery tab
9. Click Merch in sidebar — password gate appears, enter "unemployment", merch grid loads
10. Click DAW in dock — DAW opens
11. Click VCEEZY icon — portal transition fires, switches to dark mode
12. Navigate to `/collection` — navbar shows light mode style with theme toggle visible

- [ ] **Step 2: Test full mobile flow**

1. Resize to < 768px
2. Verify video wallpaper, status bar, app grid
3. Tap "History" — full-screen sheet slides up with HistorySection
4. Tap back — returns to home
5. Tap Discord — opens external link
6. Tap Finder in dock — Finder sheet with tabs
7. Switch to Merch tab — password gate, unlock, products show
8. Tap VCEEZY in dock — portal switch

- [ ] **Step 3: Fix any issues found**

Address any bugs, z-index conflicts, animation timing issues, or missing content.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "fix: integration polish — desktop and mobile flow verified"
```
