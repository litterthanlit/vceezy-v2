"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import MacOSMenuBar from "./MacOSMenuBar";
import MacOSDock from "./MacOSDock";
import MacOSWindow from "./MacOSWindow";
import FinderWindow from "./FinderWindow";
import {
  AboutVceezySection,
  CollectionSection,
  CollectionV1Section,
  CollectionV2Section,
  HistorySection,
  LostTapesSection,
  LiftoffSection,
  AboutVcenteSection,
  TeamSection,
  CollaboratorsSection,
  PlayerPreviewSection,
} from "./DesktopSections";

const APP_TITLES: Record<string, string> = {
  "collection-v1": "V1 Collection",
  "collection-v2": "V2 Collection",
  collection: "Collection",
  player: "Player",
  history: "History",
  "lost-tapes": "Lost Tapes",
  liftoff: "The Liftoff",
  about: "Vcente!",
  team: "Team",
  collaborators: "Collaborators",
  "about-vceezy": "What is VCEEZY",
};

const APP_CONTENT: Record<string, React.ReactNode> = {
  "collection-v1": <CollectionV1Section />,
  "collection-v2": <CollectionV2Section />,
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
  const router = useRouter();
  const [phase, setPhase] = useState<"scrolling" | "desktop">("scrolling");
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);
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
      const triggerPoint = window.innerHeight * 1.2;
      if (window.scrollY >= triggerPoint) {
        setPhase("desktop");
        document.body.style.overflow = "hidden";
        document.body.classList.add("desktop-active");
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
    setFinderOpen(false);
    setActiveApp(id);
  }, []);

  const closeApp = useCallback(() => {
    setActiveApp(null);
  }, []);

  const openFinder = useCallback(() => {
    setActiveApp(null);
    setFinderOpen(true);
  }, []);

  const closeFinder = useCallback(() => {
    setFinderOpen(false);
  }, []);

  const handleNavigate = useCallback((href: string) => {
    router.push(href);
  }, [router]);

  // Mobile fallback
  if (isMobile) {
    return <MobileFallback />;
  }

  return (
    <div className="bg-[--color-bg] min-h-screen">
      <ScrollVideoHero />

      {phase === "desktop" && (
        <>
          <MacOSMenuBar
            onOpenApp={openApp}
            activeApp={activeApp}
            onCloseApp={closeApp}
          />

          <MacOSDock
            onOpenFinder={openFinder}
            onNavigate={handleNavigate}
          />

          {/* Finder window */}
          <FinderWindow
            isOpen={finderOpen}
            onClose={closeFinder}
            onOpenSection={openApp}
          />

          {/* Section window */}
          {activeApp && (
            <MacOSWindow
              title={APP_TITLES[activeApp] || ""}
              isOpen={!!activeApp}
              onClose={closeApp}
              onBack={openFinder}
            >
              {APP_CONTENT[activeApp]}
            </MacOSWindow>
          )}
        </>
      )}
    </div>
  );
}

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
