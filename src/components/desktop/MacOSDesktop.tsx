"use client";

import { useState, useCallback } from "react";
import MacOSDock from "./MacOSDock";
import FinderWindow from "./FinderWindow";
import DesktopDAW from "./DesktopDAW";
import { runThemeTransition } from "@/lib/theme-transition";

// ---------------------------------------------------------------------------
// MacOSDesktop — orchestrator
// ---------------------------------------------------------------------------

type AppId = "finder" | "daw";

// Window layers sit below the dock (z 9997)
const Z_BASE = 9993;

export default function MacOSDesktop() {
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderTab, setFinderTab] = useState<"vceezy" | "gallery" | "merch">(
    "vceezy"
  );
  const [dawOpen, setDawOpen] = useState(false);
  // Back-to-front stacking order; the last entry is the key window
  const [stack, setStack] = useState<AppId[]>([]);
  // Clicking the wallpaper leaves every window in the background
  const [desktopFocused, setDesktopFocused] = useState(false);

  // --- Window management ---------------------------------------------------

  const focus = useCallback((id: AppId) => {
    setStack((prev) => [...prev.filter((w) => w !== id), id]);
    setDesktopFocused(false);
  }, []);

  const removeFromStack = useCallback((id: AppId) => {
    setStack((prev) => prev.filter((w) => w !== id));
  }, []);

  const keyWindow = desktopFocused ? null : stack[stack.length - 1] ?? null;
  const zFor = (id: AppId) => Z_BASE + Math.max(stack.indexOf(id), 0);

  // --- Dock handlers -------------------------------------------------------

  const handleOpenFinder = useCallback(() => {
    setFinderOpen(true);
    setFinderTab("vceezy");
    focus("finder");
  }, [focus]);

  const handleOpenPhotos = useCallback(() => {
    setFinderOpen(true);
    setFinderTab("gallery");
    focus("finder");
  }, [focus]);

  const handleOpenDAW = useCallback(() => {
    setDawOpen(true);
    focus("daw");
  }, [focus]);

  const closeFinder = useCallback(() => {
    setFinderOpen(false);
    removeFromStack("finder");
  }, [removeFromStack]);

  const closeDAW = useCallback(() => {
    setDawOpen(false);
    removeFromStack("daw");
  }, [removeFromStack]);

  const handlePortalSwitch = useCallback(() => {
    runThemeTransition("dark");
  }, []);

  // Active windows list for dock indicators
  const activeWindows = [
    ...(finderOpen ? ["finder"] : []),
    ...(dawOpen ? ["daw"] : []),
  ];

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === "VIDEO") {
          setDesktopFocused(true);
        }
      }}
    >
      {/* Full-screen video wallpaper — mobile-optimized source on small screens */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ zIndex: 0 }}
      >
        <source src="/media/vceezy-hero.mp4" media="(min-width: 768px)" />
        <source src="/media/vceezy-hero-mobile.mp4" />
      </video>

      {/* Finder window — folders open inside it */}
      <FinderWindow
        isOpen={finderOpen}
        onClose={closeFinder}
        onMinimize={closeFinder}
        onMouseDown={() => focus("finder")}
        isActive={keyWindow === "finder"}
        style={{ zIndex: zFor("finder") }}
        initialTab={finderTab}
      />

      {/* DAW */}
      <DesktopDAW
        isOpen={dawOpen}
        onClose={closeDAW}
        onFocus={() => focus("daw")}
        zIndex={zFor("daw")}
      />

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
