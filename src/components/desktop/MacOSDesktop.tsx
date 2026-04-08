"use client";

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import MacOSDock from "./MacOSDock";
import MacOSWindow from "./MacOSWindow";
import FinderWindow from "./FinderWindow";
import DesktopDAW from "./DesktopDAW";
import MerchMacOS from "./MerchMacOS";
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
// MobileIOS — full iOS-inspired mobile experience
// ---------------------------------------------------------------------------

const GRID_APPS = [
  { id: "about-vceezy", label: "What is\nVCEEZY", color: "#5AB2FF", abbr: "VC" },
  { id: "history", label: "History", color: "#F5A623", abbr: "Hi" },
  { id: "collection-v1", label: "V1", color: "#7ED321", abbr: "V1" },
  { id: "collection-v2", label: "V2", color: "#9B59B6", abbr: "V2" },
  { id: "liftoff", label: "Liftoff", color: "#E74C3C", abbr: "LO" },
  { id: "lost-tapes", label: "Lost\nTapes", color: "#1ABC9C", abbr: "LT" },
  { id: "team", label: "Team", color: "#EF4444", abbr: "Tm" },
  {
    id: "discord",
    label: "Discord",
    color: "#5865F2",
    abbr: "Di",
    external: "https://discord.gg/vceezy",
  },
  {
    id: "x",
    label: "X",
    color: "#000000",
    abbr: "X",
    external: "https://x.com/vceezy",
  },
  { id: "merch", label: "Merch", color: "#1A1A1A", abbr: "Me" },
] as const;

const DOCK_APPS = [
  { id: "finder", label: "Finder", color: "#007AFF", abbr: "Fi", textColor: "white" },
  { id: "photos", label: "Photos", color: "#FF375F", abbr: "Ph", textColor: "white" },
  { id: "daw", label: "DAW", color: "#1A1A1A", abbr: "DA", textColor: "white" },
  { id: "vceezy", label: "VCEEZY", color: "#FFFFFF", abbr: "VZ", textColor: "black" },
] as const;

// Folders shown in Finder's Vceezy tab (content-only, no external links)
const FINDER_FOLDERS = [
  { id: "about-vceezy", label: "What is VCEEZY" },
  { id: "history", label: "History" },
  { id: "collection-v1", label: "V1 Collection" },
  { id: "collection-v2", label: "V2 Collection" },
  { id: "liftoff", label: "The Liftoff" },
  { id: "lost-tapes", label: "Lost Tapes" },
  { id: "team", label: "Team" },
];

function IOSStatusBar() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      );
    update();
    const iv = setInterval(update, 30_000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6"
      style={{ paddingTop: "env(safe-area-inset-top, 12px)", height: 48 }}
    >
      <span className="text-white/80 text-sm font-medium">{time}</span>
      <div className="flex items-center gap-1.5">
        {/* Signal bars */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
          <rect x="0" y="8" width="3" height="4" rx="0.5" fill="white" fillOpacity="0.8" />
          <rect x="4.5" y="5" width="3" height="7" rx="0.5" fill="white" fillOpacity="0.8" />
          <rect x="9" y="2" width="3" height="10" rx="0.5" fill="white" fillOpacity="0.8" />
          <rect x="13.5" y="0" width="2.5" height="12" rx="0.5" fill="white" fillOpacity="0.6" />
        </svg>
        {/* WiFi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
          <path
            d="M8 10.5a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z"
            fill="white"
            fillOpacity="0.8"
          />
          <path
            d="M5 7.5a4.24 4.24 0 016 0"
            stroke="white"
            strokeOpacity="0.8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M2.5 5a7.07 7.07 0 0111 0"
            stroke="white"
            strokeOpacity="0.8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
        {/* Battery */}
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect
            x="0.5"
            y="0.5"
            width="21"
            height="11"
            rx="2"
            stroke="white"
            strokeOpacity="0.8"
          />
          <rect x="2" y="2" width="16" height="8" rx="1" fill="white" fillOpacity="0.8" />
          <rect x="22.5" y="3.5" width="2" height="5" rx="1" fill="white" fillOpacity="0.5" />
        </svg>
      </div>
    </div>
  );
}

function MobileIOS({
  onOpenFinder: _onOpenFinder,
  onOpenPhotos: _onOpenPhotos,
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
  const [finderTab, setFinderTab] = useState<"vceezy" | "gallery" | "merch">(
    "vceezy"
  );

  const handleGridTap = (app: (typeof GRID_APPS)[number]) => {
    if ("external" in app && app.external) {
      window.open(app.external, "_blank", "noopener");
      return;
    }
    if (app.id === "merch") {
      setFinderTab("merch");
      setFinderOpen(true);
      return;
    }
    setActiveSheet(app.id);
  };

  const handleDockTap = (id: string) => {
    switch (id) {
      case "finder":
        setFinderTab("vceezy");
        setFinderOpen(true);
        break;
      case "photos":
        setFinderTab("gallery");
        setFinderOpen(true);
        break;
      case "daw":
        onOpenDAW();
        break;
      case "vceezy":
        onPortalSwitch();
        break;
    }
  };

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

      {/* Status bar */}
      <IOSStatusBar />

      {/* App grid */}
      <div
        className="relative z-10 grid grid-cols-4 gap-y-6 gap-x-4 justify-items-center px-6"
        style={{ paddingTop: 80, paddingBottom: 112 }}
      >
        {GRID_APPS.map((app, i) => (
          <motion.button
            key={app.id}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              type: "spring",
              stiffness: 100,
              damping: 30,
              delay: i * 0.08,
            }}
            className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
            onClick={() => handleGridTap(app)}
          >
            <div
              className="w-14 h-14 rounded-[16px] flex items-center justify-center"
              style={{ backgroundColor: app.color }}
            >
              <span className="text-white text-base font-medium select-none">
                {app.abbr}
              </span>
            </div>
            <span
              className="text-[10px] text-white text-center leading-tight whitespace-pre-line"
              style={{ textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}
            >
              {app.label}
            </span>
          </motion.button>
        ))}
      </div>

      {/* iOS Dock */}
      <motion.div
        initial={{ opacity: 0, y: 40, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{
          type: "spring",
          stiffness: 100,
          damping: 30,
          delay: 2,
        }}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 px-5 py-2.5"
        style={{
          background: "rgba(255,255,255,0.15)",
          backdropFilter: "blur(40px)",
          WebkitBackdropFilter: "blur(40px)",
          border: "1px solid rgba(255,255,255,0.2)",
          borderRadius: 24,
          paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {DOCK_APPS.map((app) => (
          <button
            key={app.id}
            className="flex flex-col items-center gap-0.5 active:scale-90 transition-transform"
            onClick={() => handleDockTap(app.id)}
          >
            <div
              className="w-12 h-12 rounded-[14px] flex items-center justify-center"
              style={{ backgroundColor: app.color }}
            >
              <span
                className="text-xs font-medium select-none"
                style={{ color: app.textColor }}
              >
                {app.abbr}
              </span>
            </div>
          </button>
        ))}
      </motion.div>

      {/* Content sheets */}
      <AnimatePresence>
        {activeSheet && APP_CONTENT[activeSheet] && (
          <motion.div
            key="content-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[60] overflow-y-auto"
            style={{ background: "var(--color-bg)" }}
          >
            {/* Sticky header */}
            <div
              className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 backdrop-blur-xl"
              style={{
                background: "var(--color-bg)",
                paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
              }}
            >
              <button
                onClick={() => setActiveSheet(null)}
                className="text-sm font-medium text-blue-500 active:opacity-60"
              >
                &larr; Back
              </button>
              <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
                {APP_TITLES[activeSheet] || ""}
              </span>
              <div className="w-12" />
            </div>

            {/* Content */}
            <div className="px-4 pb-12">{APP_CONTENT[activeSheet]}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Finder sheet */}
      <AnimatePresence>
        {finderOpen && (
          <motion.div
            key="finder-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[60] overflow-y-auto"
            style={{ background: "#1E1E1E" }}
          >
            {/* Header */}
            <div
              className="sticky top-0 z-10 flex items-center justify-between px-4 py-3"
              style={{
                background: "#1E1E1E",
                paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
              }}
            >
              <button
                onClick={() => setFinderOpen(false)}
                className="text-sm font-medium text-blue-500 active:opacity-60"
              >
                Done
              </button>
              <span className="text-sm font-medium text-white">Finder</span>
              <div className="w-12" />
            </div>

            {/* Tab bar */}
            <div className="flex items-center gap-6 px-4 border-b border-white/10">
              {(["vceezy", "gallery", "merch"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFinderTab(tab)}
                  className={`pb-2 text-sm font-medium capitalize transition-colors ${
                    finderTab === tab
                      ? "text-white border-b-2 border-white"
                      : "text-white/50"
                  }`}
                >
                  {tab === "vceezy" ? "Vceezy" : tab === "gallery" ? "Gallery" : "Merch"}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="p-4">
              {finderTab === "vceezy" && (
                <div className="grid grid-cols-3 gap-4">
                  {FINDER_FOLDERS.map((folder) => (
                    <button
                      key={folder.id}
                      className="flex flex-col items-center gap-1.5 active:opacity-70"
                      onClick={() => {
                        setFinderOpen(false);
                        setActiveSheet(folder.id);
                      }}
                    >
                      <div className="w-14 h-14 rounded-[12px] bg-blue-500/90 flex items-center justify-center">
                        <svg
                          width="24"
                          height="20"
                          viewBox="0 0 24 20"
                          fill="none"
                        >
                          <path
                            d="M2 4C2 2.89543 2.89543 2 4 2H9L11 4H20C21.1046 4 22 4.89543 22 6V16C22 17.1046 21.1046 18 20 18H4C2.89543 18 2 17.1046 2 16V4Z"
                            fill="white"
                            fillOpacity="0.9"
                          />
                        </svg>
                      </div>
                      <span className="text-[10px] text-white/70 text-center leading-tight">
                        {folder.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {finderTab === "gallery" && (
                <div className="flex items-center justify-center py-20">
                  <p className="text-white/40 text-sm">Coming Soon</p>
                </div>
              )}

              {finderTab === "merch" && <MerchMacOS />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
