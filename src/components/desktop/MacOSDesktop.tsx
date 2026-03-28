"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import MacOSMenuBar from "./MacOSMenuBar";
import MacOSWindow from "./MacOSWindow";
import VceezyLogo from "@/components/layout/VceezyLogo";
import CursorDither from "./CursorDither";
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
import DesktopInstrument from "./DesktopInstrument";

// Desktop folder/file definitions
const DESKTOP_ITEMS = [
  { id: "about-vceezy", label: "What is VCEEZY", type: "folder" as const, color: "#5E9EFF" },
  { id: "history", label: "History", type: "folder" as const, color: "#F5A623" },
  { id: "collection-v1", label: "V1", type: "folder" as const, color: "#7ED321" },
  { id: "collection-v2", label: "V2", type: "folder" as const, color: "#9B59B6" },
  { id: "liftoff", label: "Liftoff", type: "folder" as const, color: "#E74C3C" },
  { id: "lost-tapes", label: "Lost Tapes", type: "folder" as const, color: "#1ABC9C" },
  { id: "team", label: "Team", type: "folder" as const, color: "#F39C12" },
  { id: "about", label: "Vcente!", type: "folder" as const, color: "#3498DB" },
  { id: "socials", label: "Socials", type: "folder" as const, color: "#E91E63" },
  { id: "keys", label: "Keys", type: "folder" as const, color: "#1A1A1A" },
  { id: "collection", label: "Collection", type: "folder" as const, color: "#6C5CE7" },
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
  socials: "Socials",
  keys: "VCEEZY Keys",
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
  socials: (
    <div className="space-y-4">
      <h2 className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-6">Socials</h2>
      <a href="https://discord.gg/mTTGvTYKaQ" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl border border-black/[0.04] hover:bg-black/[0.02] transition-colors">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="9" fill="#5865F2" /><path d="M27.1 14.5a16.5 16.5 0 00-4.1-1.3.06.06 0 00-.07.03c-.18.32-.37.73-.51 1.06a15.2 15.2 0 00-4.6 0 10.6 10.6 0 00-.52-1.06.06.06 0 00-.06-.03c-1.43.25-2.8.68-4.11 1.3a.06.06 0 00-.03.02C10.6 18.3 9.9 22 10.24 25.65a.07.07 0 00.03.05 16.6 16.6 0 005.02 2.54.06.06 0 00.07-.02c.39-.53.73-1.09 1.03-1.68a.06.06 0 00-.03-.09 10.9 10.9 0 01-1.57-.75.06.06 0 01-.01-.1c.1-.08.21-.16.32-.25a.06.06 0 01.06-.01c3.29 1.5 6.85 1.5 10.1 0a.06.06 0 01.07.01c.1.08.21.17.31.25a.06.06 0 01 0 .1c-.5.3-1.02.54-1.57.75a.06.06 0 00-.04.09c.3.59.65 1.15 1.03 1.68a.06.06 0 00.07.02 16.5 16.5 0 005.03-2.54.06.06 0 00.02-.05c.4-4.13-.67-7.72-2.82-10.9a.05.05 0 00-.03-.03zM16.7 24c-.94 0-1.72-.87-1.72-1.93s.76-1.93 1.72-1.93c.97 0 1.74.88 1.72 1.93 0 1.06-.76 1.93-1.72 1.93zm6.36 0c-.95 0-1.72-.87-1.72-1.93s.76-1.93 1.72-1.93c.96 0 1.3.88 1.72 1.93 0 1.06-.76 1.93-1.72 1.93z" fill="white" /></svg>
        <div>
          <div className="text-sm font-medium text-[--color-text-primary]">Discord</div>
          <div className="text-xs text-[--color-text-muted]">Join the VCEEZY community</div>
        </div>
      </a>
      <a href="https://x.com/VceezyNFT" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl border border-black/[0.04] hover:bg-black/[0.02] transition-colors">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="9" fill="#000" /><path d="M24.3 12h2.56l-5.6 6.4L28 28h-5.16l-4.03-5.27L14.2 28H11.63l5.98-6.84L11.4 12h5.3l3.65 4.82L24.3 12zm-.9 14.37h1.42L16.1 13.46h-1.52l8.82 12.91z" fill="white" /></svg>
        <div>
          <div className="text-sm font-medium text-[--color-text-primary]">X / Twitter</div>
          <div className="text-xs text-[--color-text-muted]">Follow @VceezyNFT</div>
        </div>
      </a>
    </div>
  ),
  keys: <DesktopInstrument />,
};

// macOS document icon — white page with colored tab and folded corner
function DocumentIcon({ color = "#5E9EFF" }: { color?: string }) {
  return (
    <svg width="44" height="56" viewBox="0 0 44 56" fill="none">
      {/* Page shadow */}
      <path d="M4 4a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H7a3 3 0 01-3-3V4z" fill="#D4D4D4" />
      {/* Page body */}
      <path d="M3 3a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H6a3 3 0 01-3-3V3z" fill="white" />
      {/* Colored top tab */}
      <rect x="3" y="0" width="21" height="6" rx="3" fill={color} />
      <rect x="3" y="3" width="21" height="3" fill={color} />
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

// Lost Tapes icon — cassette tape
function CassetteIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      {/* Shadow */}
      <rect x="3" y="5" width="46" height="32" rx="4" fill="#B0B0B0" />
      {/* Tape body */}
      <rect x="1" y="3" width="46" height="32" rx="4" fill="#1A1A1A" />
      {/* Label area */}
      <rect x="5" y="7" width="38" height="18" rx="2" fill="#1ABC9C" />
      {/* Label text lines */}
      <rect x="9" y="11" width="20" height="1.5" rx="0.75" fill="rgba(0,0,0,0.3)" />
      <rect x="9" y="14.5" width="14" height="1" rx="0.5" fill="rgba(0,0,0,0.2)" />
      {/* Tape window */}
      <rect x="12" y="18" width="24" height="4" rx="1.5" fill="#111" />
      {/* Reels */}
      <circle cx="19" cy="20" r="2.5" fill="none" stroke="#555" strokeWidth="1" />
      <circle cx="19" cy="20" r="0.8" fill="#555" />
      <circle cx="29" cy="20" r="2.5" fill="none" stroke="#555" strokeWidth="1" />
      <circle cx="29" cy="20" r="0.8" fill="#555" />
      {/* Tape between reels */}
      <line x1="21.5" y1="20" x2="26.5" y2="20" stroke="#333" strokeWidth="0.5" />
      {/* Bottom teeth */}
      <rect x="14" y="31" width="3" height="4" rx="0.5" fill="#333" />
      <rect x="20" y="31" width="8" height="4" rx="0.5" fill="#333" />
      <rect x="31" y="31" width="3" height="4" rx="0.5" fill="#333" />
      {/* Screws */}
      <circle cx="6" cy="8" r="1" fill="#333" />
      <circle cx="42" cy="8" r="1" fill="#333" />
      <circle cx="6" cy="30" r="1" fill="#333" />
      <circle cx="42" cy="30" r="1" fill="#333" />
    </svg>
  );
}

// Liftoff icon — concert/live music ticket
function LiftoffIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      {/* Shadow */}
      <rect x="3" y="5" width="46" height="30" rx="4" fill="#B0B0B0" />
      {/* Ticket body */}
      <rect x="1" y="3" width="46" height="30" rx="4" fill="#E74C3C" />
      {/* Ticket notches */}
      <circle cx="1" cy="18" r="4" fill="white" />
      <circle cx="47" cy="18" r="4" fill="white" />
      {/* Dashed tear line */}
      <line x1="36" y1="5" x2="36" y2="31" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="2 2" />
      {/* Text area */}
      <rect x="6" y="8" width="26" height="2" rx="1" fill="rgba(255,255,255,0.8)" />
      <rect x="6" y="13" width="18" height="1.5" rx="0.75" fill="rgba(255,255,255,0.5)" />
      <rect x="6" y="17" width="22" height="1.5" rx="0.75" fill="rgba(255,255,255,0.4)" />
      {/* Star / music note on stub */}
      <circle cx="40" cy="15" r="4" fill="rgba(255,255,255,0.2)" />
      <text x="40" y="18" textAnchor="middle" fill="white" fontSize="8" fontFamily="sans-serif">&#9834;</text>
      {/* ADMIT ONE text */}
      <rect x="6" y="24" width="14" height="5" rx="1" fill="rgba(255,255,255,0.15)" />
      <rect x="8" y="25.5" width="10" height="2" rx="0.5" fill="rgba(255,255,255,0.4)" />
    </svg>
  );
}

// Piano keyboard icon
function KeyboardIcon() {
  return (
    <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
      {/* Shadow */}
      <rect x="2" y="4" width="48" height="38" rx="4" fill="#C0C0C0" />
      {/* Body */}
      <rect x="0" y="2" width="48" height="38" rx="4" fill="#1A1A1A" />
      {/* White keys */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={3 + i * 6} y={10} width={5} height={26} rx={1} fill="white" />
      ))}
      {/* Black keys */}
      {[0, 1, 3, 4, 5].map((i, idx) => (
        <rect key={idx} x={6.5 + i * 6} y={10} width={3.5} height={16} rx={0.5} fill="#333" />
      ))}
    </svg>
  );
}

// Gallery icon — grid of images
function GalleryIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      {/* Shadow */}
      <rect x="3" y="5" width="46" height="42" rx="6" fill="#B0B0B0" />
      {/* Body */}
      <rect x="1" y="3" width="46" height="42" rx="6" fill="#6C5CE7" />
      {/* Grid of 4 images */}
      <rect x="5" y="7" width="18" height="16" rx="2" fill="rgba(255,255,255,0.25)" />
      <rect x="25" y="7" width="18" height="16" rx="2" fill="rgba(255,255,255,0.15)" />
      <rect x="5" y="25" width="18" height="16" rx="2" fill="rgba(255,255,255,0.15)" />
      <rect x="25" y="25" width="18" height="16" rx="2" fill="rgba(255,255,255,0.25)" />
      {/* Mountain in top-left */}
      <path d="M8 20l5-7 4 5 3-3 3 5H8z" fill="rgba(255,255,255,0.4)" />
      {/* Sun in top-left */}
      <circle cx="19" cy="11" r="2.5" fill="rgba(255,255,255,0.5)" />
      {/* Mountain in bottom-right */}
      <path d="M28 38l5-7 4 5 3-3 3 5H28z" fill="rgba(255,255,255,0.4)" />
    </svg>
  );
}

// NFT icon — shows actual NFT artwork in a rounded frame
function NFTIcon({ src, label }: { src: string; label: string }) {
  return (
    <div className="relative" style={{ width: 52, height: 56 }}>
      {/* Shadow */}
      <div className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-xl bg-black/20" />
      {/* Frame */}
      <div className="relative w-[52px] h-[52px] rounded-xl overflow-hidden border-2 border-white shadow-sm">
        <img
          src={src}
          alt={label}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    </div>
  );
}

// Seeded positions — scattered across the desktop, deterministic
const ICON_POSITIONS = [
  { x: 50, y: 70 },
  { x: 300, y: 80 },
  { x: 550, y: 60 },
  { x: 800, y: 90 },
  { x: 130, y: 230 },
  { x: 450, y: 260 },
  { x: 700, y: 210 },
  { x: 60, y: 400 },
  { x: 350, y: 420 },
  { x: 620, y: 380 },
  { x: 200, y: 520 },
];

function DesktopIcon({ item, onClick, index }: {
  item: (typeof DESKTOP_ITEMS)[number];
  onClick: () => void;
  index: number;
}) {
  const [selected, setSelected] = useState(false);
  const pos = ICON_POSITIONS[index % ICON_POSITIONS.length];

  return (
    <motion.button
      initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30, delay: index * 0.05 }}
      style={{ position: "absolute", left: pos.x, top: pos.y, width: 90 }}
      onClick={() => {
        setSelected(true);
        setTimeout(() => {
          setSelected(false);
          onClick();
        }, 150);
      }}
      onDoubleClick={onClick}
      className="flex flex-col items-center gap-1 p-2 rounded-lg cursor-pointer group"
    >
      <div className={`flex items-center justify-center transition-transform group-hover:scale-105 ${selected ? "scale-95" : ""}`}>
        {item.id === "lost-tapes" ? <CassetteIcon />
          : item.id === "liftoff" ? <LiftoffIcon />
          : item.id === "collection-v1" ? <NFTIcon src="/images/v1/ultra-rare/college-bear-ur.gif" label="V1" />
          : item.id === "collection-v2" ? <NFTIcon src="https://bafybeia2k35wbean7iggwbwbdd7bndqjpfkgvd7qq42pql2c6lofmo27ii.ipfs.dweb.link/1.png" label="V2" />
          : item.id === "keys" ? <KeyboardIcon />
          : item.id === "collection" ? <GalleryIcon />
          : <DocumentIcon color={item.color} />}
      </div>
      <span
        className={`text-[12px] font-medium text-center leading-tight px-2 py-0.5 rounded transition-colors ${
          selected
            ? "bg-[#3478F6] text-white"
            : "text-[--color-text-primary]"
        }`}
        style={{ textShadow: selected ? "none" : "0 0 8px rgba(255,255,255,0.8)" }}
      >
        {item.label}
      </span>
    </motion.button>
  );
}

export default function MacOSDesktop() {
  const router = useRouter();
  const [phase, setPhase] = useState<"scrolling" | "desktop">("scrolling");
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ScrollVideoHero is 500vh — trigger when video is settled in corner (~90% through)
  useEffect(() => {
    if (phase !== "scrolling") return;
    const onScroll = () => {
      // 500vh container — max scroll = 4.0 * innerHeight
      const triggerPoint = window.innerHeight * 3.5;
      if (window.scrollY >= triggerPoint) {
        setPhase("desktop");
        document.body.style.overflow = "hidden";
        document.body.classList.add("desktop-active");
        // Lock within the container so sticky video stays visible
        window.scrollTo({ top: window.innerHeight * 3.8 });
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
    if (item.id === "collection") {
      router.push("/collection");
      return;
    }
    openApp(item.id);
  }, [openApp, router]);

  if (isMobile) {
    return <MobileFallback />;
  }

  return (
    <div className="bg-[--color-bg] min-h-screen">
      {/* Video stays visible — scroll drives it to the corner */}
      <div className={phase === "desktop" ? "relative z-[9991] pointer-events-none" : ""}>
        <ScrollVideoHero />
      </div>

      {phase === "desktop" && (
        <>
          <CursorDither />
          <MacOSMenuBar
            onOpenApp={openApp}
            activeApp={activeApp}
            onCloseApp={closeApp}
          />

          {/* Desktop layer — fixed, full screen, offset below menu bar */}
          <div className="fixed inset-0 z-[9990] pt-[52px] pointer-events-none">
            {/* Centered watermark logo */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="opacity-20 [&>svg]:h-[300px] [&>svg]:w-auto">
                <VceezyLogo className="text-[--color-text-primary]" />
              </div>
            </motion.div>
            {/* Desktop icons — scattered positions */}
            <motion.div
              className="absolute inset-0 pointer-events-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="relative w-full h-full">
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
