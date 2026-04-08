"use client";

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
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

// ---------------------------------------------------------------------------
// Content mapping
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// MacOSDesktop — orchestrator
// ---------------------------------------------------------------------------

export default function MacOSDesktop() {
  const [openWindows, setOpenWindows] = useState<string[]>([]);
  const [windowOrder, setWindowOrder] = useState<string[]>([]);
  const [minimizedWindows, setMinimizedWindows] = useState<Set<string>>(
    new Set()
  );
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderTab, setFinderTab] = useState<"vceezy" | "gallery" | "merch">(
    "vceezy"
  );
  const [dawOpen, setDawOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Mobile check
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // --- Window management ---------------------------------------------------

  const openApp = useCallback((id: string) => {
    setOpenWindows((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setWindowOrder((prev) => [...prev.filter((w) => w !== id), id]);
    setMinimizedWindows((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const closeApp = useCallback((id: string) => {
    setOpenWindows((prev) => prev.filter((w) => w !== id));
    setWindowOrder((prev) => prev.filter((w) => w !== id));
  }, []);

  const focusWindow = useCallback((id: string) => {
    setWindowOrder((prev) => [...prev.filter((w) => w !== id), id]);
    setMinimizedWindows((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const minimizeApp = useCallback((id: string) => {
    setMinimizedWindows((prev) => new Set([...prev, id]));
  }, []);

  // --- Dock handlers -------------------------------------------------------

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

  const handleOpenFolder = useCallback(
    (folderId: string) => {
      openApp(folderId);
    },
    [openApp]
  );

  // Active windows list for dock indicators
  const activeWindows = [
    ...(finderOpen ? ["finder"] : []),
    ...(dawOpen ? ["daw"] : []),
  ];

  // --- Mobile fallback (Task 6 implements full version) --------------------

  if (isMobile) {
    return (
      <MobileIOS
        onOpenFolder={handleOpenFolder}
        onOpenFinder={handleOpenFinder}
        onOpenPhotos={handleOpenPhotos}
        onOpenDAW={handleOpenDAW}
        onPortalSwitch={handlePortalSwitch}
      />
    );
  }

  // --- Desktop layout ------------------------------------------------------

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

// ---------------------------------------------------------------------------
// MobileIOS — placeholder (Task 6 implements the full version)
// ---------------------------------------------------------------------------

function MobileIOS(_props: {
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
        <p className="text-white/50 text-sm">iOS experience -- building...</p>
      </div>
    </div>
  );
}
