"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import MacOSMenuBar from "./MacOSMenuBar";
import MacOSWindow from "./MacOSWindow";
import VceezyLogo from "@/components/layout/VceezyLogo";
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

// Desktop folder/file definitions
const DESKTOP_ITEMS = [
  { id: "about-vceezy", label: "What is VCEEZY", type: "folder" as const },
  { id: "history", label: "History", type: "folder" as const },
  { id: "collection-v1", label: "V1", type: "folder" as const },
  { id: "collection-v2", label: "V2", type: "folder" as const },
  { id: "liftoff", label: "Liftoff", type: "folder" as const },
  { id: "lost-tapes", label: "Lost Tapes", type: "folder" as const },
  { id: "team", label: "Team", type: "folder" as const },
  { id: "about", label: "Vcente!", type: "folder" as const },
  { id: "discord", label: "Discord", type: "app" as const, href: "https://discord.gg/mTTGvTYKaQ" },
  { id: "x", label: "X", type: "app" as const, href: "https://x.com/VceezyNFT" },
];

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

// macOS document icon — white page with folded corner and text lines
function DocumentIcon() {
  return (
    <svg width="44" height="56" viewBox="0 0 44 56" fill="none">
      {/* Page shadow */}
      <path d="M4 4a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H7a3 3 0 01-3-3V4z" fill="#D4D4D4" />
      {/* Page body */}
      <path d="M3 3a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H6a3 3 0 01-3-3V3z" fill="white" />
      {/* Folded corner */}
      <path d="M24 0v12a3 3 0 003 3h13L24 0z" fill="#E8E8E8" />
      {/* Corner fold line */}
      <path d="M24 0v12a3 3 0 003 3h13" stroke="#D0D0D0" strokeWidth="0.5" fill="none" />
      {/* Text lines */}
      <rect x="9" y="22" width="22" height="1.5" rx="0.75" fill="#D0D0D0" />
      <rect x="9" y="27" width="18" height="1.5" rx="0.75" fill="#DCDCDC" />
      <rect x="9" y="32" width="20" height="1.5" rx="0.75" fill="#D0D0D0" />
      <rect x="9" y="37" width="14" height="1.5" rx="0.75" fill="#DCDCDC" />
      <rect x="9" y="42" width="22" height="1.5" rx="0.75" fill="#E4E4E4" />
    </svg>
  );
}

// Discord icon
function DiscordIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="11" fill="#5865F2" />
      <path d="M32.5 17.4a20 20 0 00-5-1.5.07.07 0 00-.08.04c-.22.38-.45.88-.62 1.28a18.4 18.4 0 00-5.6 0 12.8 12.8 0 00-.63-1.28.07.07 0 00-.08-.04c-1.73.3-3.4.82-4.97 1.57a.06.06 0 00-.03.03C12.86 22 12 26.5 12.4 30.92a.08.08 0 00.03.06 20 20 0 006.08 3.08.07.07 0 00.09-.03c.47-.64.89-1.32 1.25-2.03a.07.07 0 00-.04-.1 13.2 13.2 0 01-1.9-.91.07.07 0 01-.01-.12c.13-.1.26-.2.38-.3a.07.07 0 01.07-.01c3.99 1.82 8.3 1.82 12.25 0a.07.07 0 01.07.01c.13.1.26.2.39.3a.07.07 0 01 0 .12c-.61.35-1.24.65-1.91.91a.07.07 0 00-.04.1c.37.71.79 1.39 1.25 2.03a.07.07 0 00.09.03 20 20 0 006.09-3.08.07.07 0 00.03-.06c.48-5-.8-9.36-3.42-13.22a.06.06 0 00-.03-.03zM19.8 28.9c-1.14 0-2.08-1.05-2.08-2.34s.92-2.34 2.08-2.34c1.17 0 2.1 1.06 2.08 2.34 0 1.29-.92 2.34-2.08 2.34zm7.7 0c-1.15 0-2.08-1.05-2.08-2.34s.92-2.34 2.08-2.34c1.17 0 2.1 1.06 2.08 2.34 0 1.29-.92 2.34-2.08 2.34z" fill="white" />
    </svg>
  );
}

// X icon
function XIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="11" fill="#000" />
      <path d="M30 13h3.1l-6.8 7.7L34 35h-6.3l-4.9-6.4-5.6 6.4h-3.1l7.2-8.3L13.8 13h6.4l4.4 5.9L30 13zm-1.1 19.7h1.7L19.5 14.7h-1.8L28.9 32.7z" fill="white" />
    </svg>
  );
}

function DesktopIcon({ item, onClick, index }: {
  item: (typeof DESKTOP_ITEMS)[number];
  onClick: () => void;
  index: number;
}) {
  const [selected, setSelected] = useState(false);

  return (
    <motion.button
      initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30, delay: index * 0.05 }}
      onClick={() => {
        setSelected(true);
        setTimeout(() => {
          setSelected(false);
          onClick();
        }, 150);
      }}
      onDoubleClick={onClick}
      className="flex flex-col items-center gap-1 p-2 rounded-lg cursor-pointer group"
      style={{ width: 90 }}
    >
      <div className={`flex items-center justify-center transition-transform group-hover:scale-105 ${selected ? "scale-95" : ""}`}>
        {item.type === "folder" && <DocumentIcon />}
        {item.id === "discord" && <DiscordIcon />}
        {item.id === "x" && <XIcon />}
      </div>
      <span
        className={`text-[11px] text-center leading-tight px-1.5 py-0.5 rounded transition-colors ${
          selected
            ? "bg-[#3478F6] text-white"
            : "text-[--color-text-secondary]"
        }`}
      >
        {item.label}
      </span>
    </motion.button>
  );
}

export default function MacOSDesktop() {
  const router = useRouter();
  const [phase, setPhase] = useState<"scrolling" | "desktop">("scrolling");
  const [videoInCorner, setVideoInCorner] = useState(false);
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const pipVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (phase !== "scrolling") return;
    const onScroll = () => {
      // ScrollVideoHero is 250vh — trigger when video is fully expanded
      const triggerPoint = window.innerHeight * 1.2;
      if (window.scrollY >= triggerPoint) {
        setPhase("desktop");
        document.body.style.overflow = "hidden";
        document.body.classList.add("desktop-active");
        window.scrollTo({ top: window.innerHeight * 1.5 });
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [phase]);

  // Wait for the PiP video to play through once, then move to corner
  useEffect(() => {
    if (phase !== "desktop") return;
    const video = pipVideoRef.current;
    if (!video) return;

    const onEnded = () => {
      // One full play done — enable loop and move to corner
      video.loop = true;
      video.play();
      setVideoInCorner(true);
    };

    // Don't loop initially so `ended` event fires after one play
    video.loop = false;
    video.addEventListener("ended", onEnded);
    return () => video.removeEventListener("ended", onEnded);
  }, [phase]);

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

  const handleDesktopClick = useCallback((item: (typeof DESKTOP_ITEMS)[number]) => {
    if (item.type === "app" && "href" in item) {
      window.open(item.href, "_blank", "noopener,noreferrer");
    } else {
      openApp(item.id);
    }
  }, [openApp]);

  if (isMobile) {
    return <MobileFallback />;
  }

  return (
    <div className="bg-[--color-bg] min-h-screen">
      {/* Hide scroll video once desktop mode is active */}
      <div className={phase === "desktop" ? "invisible" : ""}>
        <ScrollVideoHero />
      </div>

      {phase === "desktop" && (
        <>
          <MacOSMenuBar
            onOpenApp={openApp}
            activeApp={activeApp}
            onCloseApp={closeApp}
          />

          {/* Desktop layer — fixed, full screen */}
          <div className="fixed inset-0 z-[9990] pt-[48px] pointer-events-none">
            {/* PiP video — sits centered, then moves to top-right corner */}
            <motion.div
              className="absolute pointer-events-auto"
              animate={videoInCorner
                ? { top: 52, right: 16, left: "auto", x: 0, y: 0, width: 220 }
                : { top: "50%", left: "50%", x: "-50%", y: "-50%", width: "55vw" }
              }
              transition={{ type: "spring", stiffness: 80, damping: 22, mass: 1.2 }}
            >
              <div
                className="rounded-lg overflow-hidden"
                style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.04)" }}
              >
                <video
                  ref={pipVideoRef}
                  src="/media/vceezy-hero.mp4"
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-auto block"
                />
              </div>
            </motion.div>

            {/* Centered watermark logo — fades in with icons */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: videoInCorner ? 1 : 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="opacity-20 [&>svg]:h-[300px] [&>svg]:w-auto">
                <VceezyLogo className="text-[--color-text-primary]" />
              </div>
            </motion.div>
            {/* Desktop icons — appear after video starts moving to corner */}
            <motion.div
              className="absolute top-4 left-6 pointer-events-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: videoInCorner ? 1 : 0 }}
              transition={{ duration: 0.4 }}
            >
              <div className="grid grid-cols-2 gap-y-1 gap-x-2" style={{ gridAutoFlow: "column", gridTemplateRows: "repeat(5, auto)" }}>
                {DESKTOP_ITEMS.map((item, i) => (
                  <DesktopIcon
                    key={item.id}
                    item={item}
                    index={i}
                    onClick={() => handleDesktopClick(item)}
                  />
                ))}
              </div>
            </motion.div>
          </div>

          {/* Active app window */}
          <AnimatePresence>
            {activeApp && (
              <MacOSWindow
                title={APP_TITLES[activeApp] || ""}
                isOpen={!!activeApp}
                onClose={closeApp}
              >
                {APP_CONTENT[activeApp]}
              </MacOSWindow>
            )}
          </AnimatePresence>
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
