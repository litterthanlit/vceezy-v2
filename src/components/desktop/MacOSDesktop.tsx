"use client";

import { useState, useEffect, useCallback } from "react";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import MacOSMenuBar from "./MacOSMenuBar";
import MacOSDock from "./MacOSDock";
import MacOSWindow from "./MacOSWindow";
import {
  AboutVceezySection,
  CollectionSection,
  HistorySection,
  LostTapesSection,
  LiftoffSection,
  AboutVcenteSection,
  TeamSection,
  CollaboratorsSection,
  PlayerPreviewSection,
} from "./DesktopSections";

const APP_TITLES: Record<string, string> = {
  collection: "Collection",
  player: "Player",
  history: "History",
  "lost-tapes": "Lost Tapes",
  liftoff: "The Liftoff",
  about: "Vcente!",
  team: "Team",
  collaborators: "Collaborators",
  "about-vceezy": "About VCEEZY",
};

const APP_CONTENT: Record<string, React.ReactNode> = {
  collection: <CollectionSection />,
  player: <PlayerPreviewSection />,
  history: <HistorySection />,
  "lost-tapes": <LostTapesSection />,
  liftoff: <LiftoffSection />,
  about: <AboutVcenteSection />,
  team: <TeamSection />,
  collaborators: <CollaboratorsSection />,
  "about-vceezy": <AboutVceezySection />,
};

export default function MacOSDesktop() {
  const [phase, setPhase] = useState<"scrolling" | "desktop">("scrolling");
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Scroll detection: enter desktop mode after video scroll
  useEffect(() => {
    if (phase !== "scrolling") return;

    const onScroll = () => {
      // ScrollVideoHero is 250vh, so max scrollY = 1.5 * innerHeight
      // Trigger desktop mode when video is nearly fully expanded (~80% through)
      const triggerPoint = window.innerHeight * 1.2;
      if (window.scrollY >= triggerPoint) {
        setPhase("desktop");
        document.body.style.overflow = "hidden";
        document.body.classList.add("desktop-active");
        // Lock scroll where the sticky video stays centered
        window.scrollTo({ top: window.innerHeight * 1.2 });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [phase]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("desktop-active");
    };
  }, []);

  const openApp = useCallback((id: string) => {
    setActiveApp(id);
  }, []);

  const closeApp = useCallback(() => {
    setActiveApp(null);
  }, []);

  // Mobile: render a simplified version with dock as bottom tab bar
  if (isMobile) {
    // Dynamic import to keep the archive out of the main bundle on desktop
    return <MobileFallback />;
  }

  return (
    <div className="bg-[--color-bg] min-h-screen">
      {/* Video scroll intro — always present */}
      <ScrollVideoHero />

      {/* Desktop mode overlay */}
      {phase === "desktop" && (
        <>
          <MacOSMenuBar
            onOpenApp={openApp}
            activeApp={activeApp}
            onCloseApp={closeApp}
          />

          <MacOSDock onOpenApp={openApp} />

          {/* Active app window */}
          {activeApp && (
            <MacOSWindow
              title={APP_TITLES[activeApp] || ""}
              isOpen={!!activeApp}
              onClose={closeApp}
            >
              {APP_CONTENT[activeApp]}
            </MacOSWindow>
          )}
        </>
      )}
    </div>
  );
}

// Mobile fallback — simplified scrollable layout
function MobileFallback() {
  return (
    <div className="bg-[--color-bg]">
      <ScrollVideoHero />
      <div className="px-6 py-12 space-y-16">
        <AboutVceezySection />
        <CollectionSection />
        <HistorySection />
        <LostTapesSection />
        <LiftoffSection />
        <AboutVcenteSection />
        <TeamSection />
        <CollaboratorsSection />
      </div>
    </div>
  );
}
