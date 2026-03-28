"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import MacOSMenuBar from "./MacOSMenuBar";
import MacOSWindow from "./MacOSWindow";
import VceezyLogo from "@/components/layout/VceezyLogo";
import CursorDither from "./CursorDither";
import BootScreen from "./BootScreen";
import ThemeToggle from "@/components/layout/ThemeToggle";
import DesktopContextMenu, { ContextMenuItem } from "./DesktopContextMenu";
import WallpaperSelector, {
  WALLPAPERS,
  WallpaperKey,
  WALLPAPER_STORAGE_KEY,
} from "./WallpaperSelector";
import SpotlightSearch from "./SpotlightSearch";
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
import DesktopDAW from "./DesktopDAW";

// Desktop folder/file definitions
const DESKTOP_ITEMS = [
  { id: "about-vceezy", label: "What is VCEEZY", type: "folder" as const, color: "#34D399" },
  { id: "history", label: "History", type: "folder" as const, color: "#3B82F6" },
  { id: "collection-v1", label: "V1", type: "folder" as const, color: "#7ED321" },
  { id: "collection-v2", label: "V2", type: "folder" as const, color: "#9B59B6" },
  { id: "liftoff", label: "Liftoff", type: "folder" as const, color: "#E74C3C" },
  { id: "lost-tapes", label: "Lost Tapes", type: "folder" as const, color: "#1ABC9C" },
  { id: "team", label: "Team", type: "folder" as const, color: "#EF4444" },
  { id: "about", label: "VCENTE!", type: "folder" as const, color: "#FBBF24" },
  { id: "socials", label: "Socials", type: "folder" as const, color: "#E91E63" },
  { id: "keys", label: "Keys", type: "folder" as const, color: "#1A1A1A" },
  { id: "daw", label: "DAW", type: "folder" as const, color: "#1A1A1A" },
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
  about: "VCENTE!",
  team: "Team",
  collaborators: "Collaborators",
  "about-vceezy": "What is VCEEZY",
  socials: "Socials",
  keys: "VCEEZY Keys",
  daw: "VCEEZY DAW",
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
};

// macOS document icon — white page with colored tab and folded corner
function DocumentIcon({ color = "#5E9EFF" }: { color?: string }) {
  return (
    <svg width="44" height="56" viewBox="0 0 44 56" fill="none">
      <path d="M4 4a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H7a3 3 0 01-3-3V4z" fill="#D4D4D4" />
      <path d="M3 3a3 3 0 013-3h18l15 15v34a3 3 0 01-3 3H6a3 3 0 01-3-3V3z" fill="white" />
      <rect x="3" y="0" width="21" height="6" rx="3" fill={color} />
      <rect x="3" y="3" width="21" height="3" fill={color} />
      <path d="M24 0v12a3 3 0 003 3h13L24 0z" fill="#E8E8E8" />
      <path d="M24 0v12a3 3 0 003 3h13" stroke="#D0D0D0" strokeWidth="0.5" fill="none" />
      <rect x="9" y="22" width="22" height="1.5" rx="0.75" fill="#D0D0D0" />
      <rect x="9" y="27" width="18" height="1.5" rx="0.75" fill="#DCDCDC" />
      <rect x="9" y="32" width="20" height="1.5" rx="0.75" fill="#D0D0D0" />
      <rect x="9" y="37" width="14" height="1.5" rx="0.75" fill="#DCDCDC" />
      <rect x="9" y="42" width="22" height="1.5" rx="0.75" fill="#E4E4E4" />
    </svg>
  );
}

function CassetteIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      <rect x="3" y="5" width="46" height="32" rx="4" fill="#B0B0B0" />
      <rect x="1" y="3" width="46" height="32" rx="4" fill="#1A1A1A" />
      <rect x="5" y="7" width="38" height="18" rx="2" fill="#1ABC9C" />
      <rect x="9" y="11" width="20" height="1.5" rx="0.75" fill="rgba(0,0,0,0.3)" />
      <rect x="9" y="14.5" width="14" height="1" rx="0.5" fill="rgba(0,0,0,0.2)" />
      <rect x="12" y="18" width="24" height="4" rx="1.5" fill="#111" />
      <circle cx="19" cy="20" r="2.5" fill="none" stroke="#555" strokeWidth="1" />
      <circle cx="19" cy="20" r="0.8" fill="#555" />
      <circle cx="29" cy="20" r="2.5" fill="none" stroke="#555" strokeWidth="1" />
      <circle cx="29" cy="20" r="0.8" fill="#555" />
      <line x1="21.5" y1="20" x2="26.5" y2="20" stroke="#333" strokeWidth="0.5" />
      <rect x="14" y="31" width="3" height="4" rx="0.5" fill="#333" />
      <rect x="20" y="31" width="8" height="4" rx="0.5" fill="#333" />
      <rect x="31" y="31" width="3" height="4" rx="0.5" fill="#333" />
      <circle cx="6" cy="8" r="1" fill="#333" />
      <circle cx="42" cy="8" r="1" fill="#333" />
      <circle cx="6" cy="30" r="1" fill="#333" />
      <circle cx="42" cy="30" r="1" fill="#333" />
    </svg>
  );
}

function LiftoffIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      <rect x="3" y="5" width="46" height="30" rx="4" fill="#B0B0B0" />
      <rect x="1" y="3" width="46" height="30" rx="4" fill="#E74C3C" />
      <circle cx="1" cy="18" r="4" fill="white" />
      <circle cx="47" cy="18" r="4" fill="white" />
      <line x1="36" y1="5" x2="36" y2="31" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="6" y="8" width="26" height="2" rx="1" fill="rgba(255,255,255,0.8)" />
      <rect x="6" y="13" width="18" height="1.5" rx="0.75" fill="rgba(255,255,255,0.5)" />
      <rect x="6" y="17" width="22" height="1.5" rx="0.75" fill="rgba(255,255,255,0.4)" />
      <circle cx="40" cy="15" r="4" fill="rgba(255,255,255,0.2)" />
      <text x="40" y="18" textAnchor="middle" fill="white" fontSize="8" fontFamily="sans-serif">&#9834;</text>
      <rect x="6" y="24" width="14" height="5" rx="1" fill="rgba(255,255,255,0.15)" />
      <rect x="8" y="25.5" width="10" height="2" rx="0.5" fill="rgba(255,255,255,0.4)" />
    </svg>
  );
}

function KeyboardIcon() {
  return (
    <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
      <rect x="2" y="4" width="48" height="38" rx="4" fill="#C0C0C0" />
      <rect x="0" y="2" width="48" height="38" rx="4" fill="#1A1A1A" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={3 + i * 6} y={10} width={5} height={26} rx={1} fill="white" />
      ))}
      {[0, 1, 3, 4, 5].map((i, idx) => (
        <rect key={idx} x={6.5 + i * 6} y={10} width={3.5} height={16} rx={0.5} fill="#333" />
      ))}
    </svg>
  );
}

function DAWIcon() {
  return (
    <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
      <rect x="2" y="4" width="48" height="38" rx="4" fill="#C0C0C0" />
      <rect x="0" y="2" width="48" height="38" rx="4" fill="#1A1A1A" />
      {/* Step grid — 4x4 */}
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={4 + col * 6}
            y={6 + row * 5}
            width={5}
            height={4}
            rx={0.5}
            fill={(row + col) % 3 === 0 ? "#85FF89" : "rgba(133,255,137,0.15)"}
          />
        ))
      )}
      {/* Mini keyboard at bottom */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={28 + i * 4} y={10} width={3} height={16} rx={0.5} fill="white" />
      ))}
      {[0, 1, 3].map((i, idx) => (
        <rect key={idx} x={30 + i * 4} y={10} width={2} height={9} rx={0.5} fill="#333" />
      ))}
    </svg>
  );
}

function GalleryIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      {/* Shadow */}
      <rect x="3" y="5" width="46" height="42" rx="10" fill="#B0B0B0" />
      {/* Body — VCEEZY dark */}
      <rect x="1" y="3" width="46" height="42" rx="10" fill="#1A1A1A" />
      {/* 2x2 grid */}
      <rect x="5" y="7" width="17" height="16" rx="3" fill="#2a2a2a" />
      <rect x="24" y="7" width="19" height="16" rx="3" fill="#2a2a2a" />
      <rect x="5" y="25" width="17" height="16" rx="3" fill="#2a2a2a" />
      <rect x="24" y="25" width="19" height="16" rx="3" fill="#2a2a2a" />
      {/* Bear ears */}
      <circle cx="10" cy="12" r="3" fill="#444" />
      <circle cx="18" cy="12" r="3" fill="#444" />
      {/* Bear head */}
      <circle cx="14" cy="17" r="5" fill="#444" />
      {/* Eyes */}
      <circle cx="12" cy="16" r="1" fill="#85FF89" />
      <circle cx="16" cy="16" r="1" fill="#85FF89" />
      {/* V logo top-right */}
      <text x="33" y="18" textAnchor="middle" fill="#85FF89" fontSize="10" fontFamily="monospace" fontWeight="bold">V</text>
      {/* 500 count bottom-left */}
      <text x="14" y="36" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontFamily="monospace">500</text>
      {/* VCZY bottom-right */}
      <text x="33" y="36" textAnchor="middle" fill="#85FF89" fontSize="6" fontFamily="monospace" fontWeight="bold">VCZY</text>
    </svg>
  );
}

function NFTIcon({ src, label }: { src: string; label: string }) {
  return (
    <div className="relative" style={{ width: 52, height: 56 }}>
      <div className="relative w-[52px] h-[52px] rounded-lg overflow-hidden border border-black/10">
        <img src={src} alt={label} className="w-full h-full object-cover" loading="lazy" draggable={false} />
      </div>
    </div>
  );
}

// Seeded positions — scattered across the desktop, deterministic
// Grouped icon positions — clustered by section
// Music (top-right): Player, Lost Tapes, Liftoff, Keys
// Collection (top-left): V1, V2, Collection
// About (bottom-left): What is VCEEZY, History, Vcente!, Team
// Other (bottom-right): Socials
const ICON_POSITIONS: Record<string, { x: number; y: number }> = {
  // Collection cluster — top-left
  "about-vceezy": { x: 60, y: 80 },
  "collection-v1": { x: 180, y: 95 },
  "collection-v2": { x: 300, y: 75 },
  collection: { x: 420, y: 90 },
  // Music cluster — top-right
  "lost-tapes": { x: 700, y: 80 },
  liftoff: { x: 830, y: 95 },
  keys: { x: 960, y: 75 },
  daw: { x: 960, y: 210 },
  // People cluster — bottom-left
  team: { x: 80, y: 320 },
  about: { x: 200, y: 340 },
  history: { x: 320, y: 310 },
  // Other — bottom-right
  socials: { x: 750, y: 350 },
};

const ICON_POSITIONS_KEY = "vceezy-icon-positions";

// Descriptions for "Get Info"
const ITEM_DESCRIPTIONS: Record<string, string> = {
  "about-vceezy": "The story and mission behind VCEEZY — a music NFT platform on the Hedera network.",
  history: "A timeline of the VCEEZY project from its origins to where it is today.",
  "collection-v1": "The original V1 NFT collection. Rare pieces, iconic artwork.",
  "collection-v2": "The V2 collection — the next evolution of VCEEZY NFTs.",
  liftoff: "The Liftoff live event — where it all began.",
  "lost-tapes": "Exclusive unreleased tracks minted as NFTs.",
  team: "The team behind VCEEZY.",
  about: "About Vcente — the artist at the center of the VCEEZY universe.",
  socials: "Find VCEEZY on Discord and X / Twitter.",
  keys: "Play the VCEEZY keyboard instrument.",
  daw: "VCEEZY DAW — step sequencer, synth, and beat maker.",
  collection: "Browse the full NFT collection.",
};

function HistoryIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      <rect x="3" y="5" width="46" height="42" rx="10" fill="#C0C0C0" />
      <rect x="1" y="3" width="46" height="42" rx="10" fill="#F5A623" />
      {/* Book spine */}
      <rect x="10" y="10" width="4" height="28" rx="1" fill="rgba(255,255,255,0.35)" />
      {/* Book cover */}
      <rect x="14" y="10" width="24" height="28" rx="2" fill="rgba(255,255,255,0.25)" />
      {/* Pages */}
      <rect x="16" y="12" width="20" height="24" rx="1" fill="rgba(255,255,255,0.5)" />
      {/* Text lines */}
      <line x1="19" y1="17" x2="33" y2="17" stroke="rgba(245,166,35,0.5)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="19" y1="21" x2="30" y2="21" stroke="rgba(245,166,35,0.35)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="19" y1="25" x2="32" y2="25" stroke="rgba(245,166,35,0.35)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="19" y1="29" x2="28" y2="29" stroke="rgba(245,166,35,0.35)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function SocialsIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
      <rect x="3" y="5" width="46" height="42" rx="10" fill="#C0C0C0" />
      <rect x="1" y="3" width="46" height="42" rx="10" fill="#E91E63" />
      {/* Back bubble */}
      <rect x="10" y="10" width="22" height="16" rx="8" fill="rgba(255,255,255,0.35)" />
      <path d="M14 26l-2 5 6-3" fill="rgba(255,255,255,0.35)" />
      {/* Front bubble */}
      <rect x="18" y="18" width="22" height="16" rx="8" fill="rgba(255,255,255,0.55)" />
      <path d="M36 34l2 5-6-3" fill="rgba(255,255,255,0.55)" />
      {/* Dots in front bubble */}
      <circle cx="25" cy="26" r="1.5" fill="rgba(255,255,255,0.9)" />
      <circle cx="29" cy="26" r="1.5" fill="rgba(255,255,255,0.9)" />
      <circle cx="33" cy="26" r="1.5" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}

function getIconContent(item: (typeof DESKTOP_ITEMS)[number]) {
  if (item.id === "lost-tapes") return <CassetteIcon />;
  if (item.id === "liftoff") return <LiftoffIcon />;
  if (item.id === "collection-v1") return <NFTIcon src="/images/v1/ultra-rare/college-bear-ur.gif" label="V1" />;
  if (item.id === "collection-v2") return <NFTIcon src="https://bafybeia2k35wbean7iggwbwbdd7bndqjpfkgvd7qq42pql2c6lofmo27ii.ipfs.dweb.link/1.png" label="V2" />;
  if (item.id === "keys") return <KeyboardIcon />;
  if (item.id === "daw") return <DAWIcon />;
  if (item.id === "collection") return <GalleryIcon />;
  if (item.id === "socials") return <SocialsIcon />;
  return <DocumentIcon color={item.color} />;
}

function DesktopIcon({
  item,
  onClick,
  index,
  position,
  onPositionChange,
  onContextMenu,
  hidden,
  darkWallpaper,
}: {
  item: (typeof DESKTOP_ITEMS)[number];
  onClick: () => void;
  index: number;
  position: { x: number; y: number };
  onPositionChange: (id: string, x: number, y: number) => void;
  onContextMenu: (e: React.MouseEvent, item: (typeof DESKTOP_ITEMS)[number]) => void;
  hidden?: boolean;
  darkWallpaper?: boolean;
}) {
  const [selected, setSelected] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const startRef = useRef({ x: 0, y: 0, moved: false });

  if (hidden) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    startRef.current = { x: e.clientX, y: e.clientY, moved: false };
    setDragOffset({ x: 0, y: 0 });

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startRef.current.x;
      const dy = ev.clientY - startRef.current.y;
      if (!startRef.current.moved && Math.abs(dx) + Math.abs(dy) > 8) {
        startRef.current.moved = true;
        setDragging(true);
      }
      if (startRef.current.moved) {
        setDragOffset({ x: dx, y: dy });
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (startRef.current.moved) {
        const dx = ev.clientX - startRef.current.x;
        const dy = ev.clientY - startRef.current.y;
        onPositionChange(item.id, position.x + dx, position.y + dy);
      }
      setDragging(false);
      setDragOffset({ x: 0, y: 0 });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleClick = () => {
    if (startRef.current.moved) return;
    setSelected(true);
    setTimeout(() => {
      setSelected(false);
      onClick();
    }, 150);
  };

  return (
    <div
      style={{
        position: "absolute",
        left: position.x + dragOffset.x,
        top: position.y + dragOffset.y,
        width: 100,
        zIndex: dragging ? 9999 : undefined,
        cursor: dragging ? "grabbing" : "pointer",
      }}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onDoubleClick={() => { if (!startRef.current.moved) onClick(); }}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu(e, item);
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
        animate={{ opacity: dragging ? 0.7 : 1, y: 0, filter: "blur(0px)" }}
        transition={{ type: "spring", stiffness: 100, damping: 30, delay: dragging ? 0 : index * 0.08 }}
        className="flex flex-col items-center gap-1 p-2 rounded-lg group"
      >
        <div
          className={`flex items-center justify-center transition-transform scale-[1.2] group-hover:scale-[1.28] ${selected ? "scale-110" : ""}`}
        >
          {getIconContent(item)}
        </div>
        <span
          className={`text-[13px] font-medium text-center leading-tight px-2 py-0.5 rounded transition-colors pointer-events-none ${
            selected ? "bg-[#3478F6] text-white" : darkWallpaper ? "text-white" : "text-[--color-text-primary]"
          }`}
          style={{ textShadow: selected ? "none" : darkWallpaper ? "0 1px 4px rgba(0,0,0,0.6)" : "0 0 8px rgba(255,255,255,0.8)" }}
        >
          {item.label}
        </span>
      </motion.div>
    </div>
  );
}

// Wallpaper rendering
function desktopBackgroundStyle(wallpaperKey: WallpaperKey): React.CSSProperties {
  const wp = WALLPAPERS.find((w) => w.key === wallpaperKey);
  if (!wp) return { background: "#FCFCFC" };
  if (wp.background.startsWith("linear-gradient") || wp.background.startsWith("radial-gradient")) {
    return { background: wp.background };
  }
  return { backgroundColor: wp.background };
}

export default function MacOSDesktop() {
  const router = useRouter();
  const [bootDone, setBootDone] = useState(false);
  const [phase, setPhase] = useState<"scrolling" | "desktop">("scrolling");
  const [openWindows, setOpenWindows] = useState<string[]>([]);
  const [windowOrder, setWindowOrder] = useState<string[]>([]); // z-index order, last = top
  const [minimizedWindows, setMinimizedWindows] = useState<Set<string>>(new Set());
  const [isMobile, setIsMobile] = useState(false);

  // Icon positions — loaded from localStorage, fallback to ICON_POSITIONS
  const [iconPositions, setIconPositions] = useState<Record<string, { x: number; y: number }>>({});

  // Hidden icons (trashed until refresh)
  const [hiddenIcons, setHiddenIcons] = useState<Set<string>>(new Set());

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  // Wallpaper
  const [wallpaper, setWallpaper] = useState<WallpaperKey>("default");
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [videoExpanded, setVideoExpanded] = useState(false);

  // Spotlight
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  // "Get Info" tooltip
  const [infoTooltip, setInfoTooltip] = useState<{ label: string; desc: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Load saved icon positions from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ICON_POSITIONS_KEY);
      if (saved) {
        setIconPositions(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  // Load saved wallpaper from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WALLPAPER_STORAGE_KEY);
      if (saved) {
        setWallpaper(saved as WallpaperKey);
      }
    } catch {
      // ignore
    }
  }, []);

  const handlePositionChange = useCallback((id: string, x: number, y: number) => {
    setIconPositions((prev) => {
      const next = { ...prev, [id]: { x, y } };
      try {
        localStorage.setItem(ICON_POSITIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const getPosition = useCallback(
    (id: string) => {
      if (iconPositions[id]) return iconPositions[id];
      return ICON_POSITIONS[id] || { x: 60, y: 80 };
    },
    [iconPositions]
  );

  const sortIcons = useCallback(() => {
    const next: Record<string, { x: number; y: number }> = { ...ICON_POSITIONS };
    setIconPositions(next);
    try {
      localStorage.setItem(ICON_POSITIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  // ScrollVideoHero scroll-to-desktop trigger
  useEffect(() => {
    if (phase !== "scrolling") return;
    const onScroll = () => {
      const triggerPoint = window.innerHeight * 3.5;
      if (window.scrollY >= triggerPoint) {
        setPhase("desktop");
        document.body.style.overflow = "hidden";
        document.body.classList.add("desktop-active");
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

  // Cmd+K for spotlight
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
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

  const handleDesktopClick = useCallback(
    (item: (typeof DESKTOP_ITEMS)[number]) => {
      if (item.id === "collection") {
        router.push("/collection");
        return;
      }
      openApp(item.id);
    },
    [openApp, router]
  );

  // Desktop right-click
  const handleDesktopContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setInfoTooltip(null);
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          { label: "Change Wallpaper", action: () => setWallpaperOpen(true) },
          {
            label: "Sort Icons",
            action: sortIcons,
          },
          { separator: true },
          {
            label: "About This Mac",
            action: () => openApp("about-vceezy"),
          },
        ],
      });
    },
    [openApp, sortIcons]
  );

  // Icon right-click
  const handleIconContextMenu = useCallback(
    (e: React.MouseEvent, item: (typeof DESKTOP_ITEMS)[number]) => {
      e.preventDefault();
      e.stopPropagation();
      setInfoTooltip(null);
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          { label: "Open", action: () => handleDesktopClick(item) },
          {
            label: "Get Info",
            action: () => {
              setInfoTooltip({
                label: item.label,
                desc: ITEM_DESCRIPTIONS[item.id] || "No description available.",
                x: e.clientX,
                y: e.clientY,
              });
            },
          },
        ],
      });
    },
    [handleDesktopClick]
  );

  const handleWallpaperSelect = useCallback((key: WallpaperKey) => {
    setWallpaper(key);
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, key);
    } catch {
      // ignore
    }
  }, []);

  if (isMobile) {
    return <MobileFallback />;
  }

  return (
    <>
      {/* Boot screen — renders before scroll hero on first visit */}
      {!bootDone && <BootScreen onComplete={() => setBootDone(true)} />}

      <div className="bg-[--color-bg] min-h-screen">
        <div className={phase === "desktop" ? "hidden" : ""}>
          <ScrollVideoHero />
        </div>

        {phase === "desktop" && (
          <>
            <CursorDither />
            <MacOSMenuBar
              onOpenApp={openApp}
              activeApp={windowOrder.length > 0 ? windowOrder[windowOrder.length - 1] : null}
              onCloseApp={() => { if (windowOrder.length > 0) closeApp(windowOrder[windowOrder.length - 1]); }}
              onOpenSpotlight={() => setSpotlightOpen(true)}
              onChangeWallpaper={() => setWallpaperOpen(true)}
            />

            {/* Desktop layer */}
            <div
              className="fixed inset-0 z-[9990] pt-[52px] pointer-events-none"
              style={desktopBackgroundStyle(wallpaper)}
            >
              {/* Subtle grid overlay — only on default wallpaper */}
              {wallpaper === "default" && (
                <div
                  className="absolute inset-0 opacity-[0.04] pointer-events-none"
                  style={{
                    backgroundImage: "linear-gradient(#1A1A1A 1px, transparent 1px), linear-gradient(90deg, #1A1A1A 1px, transparent 1px)",
                    backgroundSize: "80px 80px",
                  }}
                />
              )}

              {/* PiP video — top right corner, click to expand */}
              <motion.div
                className="absolute top-14 right-3 pointer-events-auto cursor-pointer"
                initial={{ opacity: 0, scale: 0.8, filter: "blur(4px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={{ type: "spring", stiffness: 200, damping: 25, delay: 0.3 }}
                onClick={() => setVideoExpanded(true)}
                whileHover={{ scale: 1.04, transition: { type: "spring", stiffness: 300, damping: 20 } }}
              >
                <div
                  className="rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-black/[0.06]"
                  style={{ width: 220 }}
                >
                  <video
                    src="/media/vceezy-hero.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-auto block"
                  />
                </div>
              </motion.div>

              {/* Video lightbox */}
              <AnimatePresence>
                {videoExpanded && (
                  <motion.div
                    className="fixed inset-0 z-[99999] flex items-center justify-center pointer-events-auto cursor-pointer"
                    onClick={() => setVideoExpanded(false)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Backdrop */}
                    <motion.div
                      className="absolute inset-0 bg-black/60"
                      style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    />
                    {/* Expanded video */}
                    <motion.div
                      className="relative w-[85vw] max-w-4xl rounded-2xl overflow-hidden shadow-[0_16px_60px_rgba(0,0,0,0.25)]"
                      onClick={(e) => e.stopPropagation()}
                      initial={{ scale: 0.6, opacity: 0, filter: "blur(8px)" }}
                      animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                      exit={{ scale: 0.6, opacity: 0, filter: "blur(8px)" }}
                      transition={{ type: "spring", stiffness: 300, damping: 28 }}
                    >
                      <video
                        src="/media/vceezy-hero.mp4"
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-auto block"
                      />
                      {/* Close button */}
                      <button
                        onClick={() => setVideoExpanded(false)}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center transition-colors"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M2 2l10 10M12 2L2 12" stroke="white" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Centered watermark logo */}
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <div
                  className={`[&>svg]:h-[300px] [&>svg]:w-auto ${
                    wallpaper === "dark-mesh" || wallpaper === "catalina"
                      ? "opacity-10 invert"
                      : "opacity-20"
                  }`}
                >
                  <VceezyLogo className="text-[--color-text-primary]" />
                </div>
              </motion.div>

              {/* Desktop icons */}
              <motion.div
                className="absolute inset-0 pointer-events-auto"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                onContextMenu={handleDesktopContextMenu}
              >
                <div className="relative w-full h-full">
                  {DESKTOP_ITEMS.map((item, i) => (
                    <DesktopIcon
                      key={item.id}
                      item={item}
                      index={i}
                      position={getPosition(item.id)}
                      onClick={() => handleDesktopClick(item)}
                      onPositionChange={handlePositionChange}
                      onContextMenu={handleIconContextMenu}
                      hidden={hiddenIcons.has(item.id)}
                      darkWallpaper={WALLPAPERS.find((w) => w.key === wallpaper)?.isDark}
                    />
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Open windows — multiple supported */}
            <AnimatePresence>
              {openWindows.filter((id) => id !== "keys" && id !== "daw").map((id) => (
                <MacOSWindow
                  key={id}
                  title={APP_TITLES[id] || ""}
                  isOpen={true}
                  onClose={() => closeApp(id)}
                  style={{ zIndex: 9993 + windowOrder.indexOf(id) }}
                  onMouseDown={() => focusWindow(id)}
                  minimized={minimizedWindows.has(id)}
                  onMinimize={() => minimizeApp(id)}
                >
                  {APP_CONTENT[id]}
                </MacOSWindow>
              ))}
            </AnimatePresence>

            {/* Keys — standalone synth plugin */}
            <DesktopInstrument isOpen={openWindows.includes("keys")} onClose={() => closeApp("keys")} />

            {/* DAW — standalone beat maker */}
            <DesktopDAW isOpen={openWindows.includes("daw")} onClose={() => closeApp("daw")} />

            {/* Context menu */}
            <AnimatePresence>
              {contextMenu && (
                <DesktopContextMenu
                  x={contextMenu.x}
                  y={contextMenu.y}
                  items={contextMenu.items}
                  onClose={() => setContextMenu(null)}
                />
              )}
            </AnimatePresence>

            {/* "Get Info" tooltip */}
            <AnimatePresence>
              {infoTooltip && (
                <motion.div
                  className="fixed z-[99999] max-w-[260px] rounded-xl border border-black/[0.06] p-3 pointer-events-none"
                  style={{
                    left: infoTooltip.x + 12,
                    top: infoTooltip.y + 12,
                    background: "rgba(255,255,255,0.95)",
                    backdropFilter: "blur(20px)",
                    WebkitBackdropFilter: "blur(20px)",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
                  }}
                  initial={{ opacity: 0, y: -4, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(4px)" }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  onClick={() => setInfoTooltip(null)}
                >
                  <p className="text-[13px] font-medium text-[--color-text-primary] mb-1">
                    {infoTooltip.label}
                  </p>
                  <p className="text-[12px] text-[--color-text-secondary] leading-relaxed">
                    {infoTooltip.desc}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dismiss info tooltip on click */}
            {infoTooltip && (
              <div
                className="fixed inset-0 z-[99998]"
                onClick={() => setInfoTooltip(null)}
              />
            )}

            {/* Wallpaper selector */}
            <AnimatePresence>
              {wallpaperOpen && (
                <WallpaperSelector
                  current={wallpaper}
                  onSelect={handleWallpaperSelect}
                  onClose={() => setWallpaperOpen(false)}
                />
              )}
            </AnimatePresence>

            {/* Spotlight search */}
            <SpotlightSearch
              isOpen={spotlightOpen}
              onClose={() => setSpotlightOpen(false)}
              onOpenApp={openApp}
              desktopItems={DESKTOP_ITEMS}
              appTitles={APP_TITLES}
            />

            {/* Onboarding hint */}
            <OnboardingHint />

            {/* Dock — shows open windows */}
            <Dock
              openWindows={openWindows}
              windowOrder={windowOrder}
              minimizedWindows={minimizedWindows}
              onFocus={focusWindow}
              onClose={closeApp}
            />
          </>
        )}
      </div>
    </>
  );
}

// --- Dock icons for each app/window ---
const DOCK_ICONS: Record<string, React.ReactNode> = {
  "about-vceezy": (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#5E9EFF" />
      <text x="14" y="19" textAnchor="middle" fill="white" fontSize="14" fontFamily="sans-serif" fontWeight="500">?</text>
    </svg>
  ),
  history: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#F5A623" />
      <circle cx="14" cy="14" r="7" stroke="white" strokeWidth="1.5" fill="none" />
      <line x1="14" y1="10" x2="14" y2="14" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="14" y1="14" x2="17" y2="16" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  "collection-v1": (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#7ED321" />
      <text x="14" y="19" textAnchor="middle" fill="white" fontSize="12" fontFamily="monospace" fontWeight="bold">V1</text>
    </svg>
  ),
  "collection-v2": (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#9B59B6" />
      <text x="14" y="19" textAnchor="middle" fill="white" fontSize="12" fontFamily="monospace" fontWeight="bold">V2</text>
    </svg>
  ),
  liftoff: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#E74C3C" />
      <text x="14" y="19" textAnchor="middle" fill="white" fontSize="14" fontFamily="sans-serif">&#9834;</text>
    </svg>
  ),
  "lost-tapes": (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#1ABC9C" />
      <rect x="6" y="10" width="16" height="10" rx="1.5" fill="rgba(255,255,255,0.25)" />
      <circle cx="11" cy="15" r="2" stroke="white" strokeWidth="1" fill="none" />
      <circle cx="17" cy="15" r="2" stroke="white" strokeWidth="1" fill="none" />
      <line x1="13" y1="15" x2="15" y2="15" stroke="white" strokeWidth="0.5" />
    </svg>
  ),
  team: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#F39C12" />
      <circle cx="14" cy="11" r="3" fill="white" />
      <path d="M8 22c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="white" />
    </svg>
  ),
  about: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#3498DB" />
      <text x="14" y="19" textAnchor="middle" fill="white" fontSize="13" fontFamily="sans-serif" fontWeight="500">V</text>
    </svg>
  ),
  socials: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#E91E63" />
      <circle cx="11" cy="16" r="1.5" fill="white" />
      <circle cx="14" cy="16" r="1.5" fill="white" />
      <circle cx="17" cy="16" r="1.5" fill="white" />
    </svg>
  ),
  keys: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#1A1A1A" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={5 + i * 4} y={10} width={3} height={12} rx={0.5} fill="white" />
      ))}
      {[0, 1, 3].map((i, idx) => (
        <rect key={idx} x={7 + i * 4} y={10} width={2} height={7} rx={0.5} fill="#333" />
      ))}
    </svg>
  ),
  daw: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#1A1A1A" />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={4 + col * 5}
            y={5 + row * 5}
            width={4}
            height={4}
            rx={0.5}
            fill={(row + col) % 3 === 0 ? "#85FF89" : "rgba(133,255,137,0.2)"}
          />
        ))
      )}
    </svg>
  ),
  collection: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#6C5CE7" />
      <rect x="5" y="5" width="8" height="8" rx="1.5" fill="rgba(255,255,255,0.3)" />
      <rect x="15" y="5" width="8" height="8" rx="1.5" fill="rgba(255,255,255,0.3)" />
      <rect x="5" y="15" width="8" height="8" rx="1.5" fill="rgba(255,255,255,0.3)" />
      <rect x="15" y="15" width="8" height="8" rx="1.5" fill="rgba(255,255,255,0.3)" />
    </svg>
  ),
  player: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#1A1A1A" />
      <polygon points="11,8 22,14 11,20" fill="white" />
    </svg>
  ),
  collaborators: (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="6" fill="#8E44AD" />
      <circle cx="11" cy="11" r="3" fill="white" />
      <circle cx="17" cy="11" r="3" fill="white" />
      <path d="M5 22c0-3 2.5-5.5 5.5-5.5h7c3 0 5.5 2.5 5.5 5.5" fill="white" />
    </svg>
  ),
};

function OnboardingHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("vceezy-onboarding-seen")) return;
      sessionStorage.setItem("vceezy-onboarding-seen", "1");
    } catch { /* ignore */ }

    const showTimer = setTimeout(() => setVisible(true), 1200);
    const hideTimer = setTimeout(() => setVisible(false), 6200);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed bottom-16 left-1/2 z-[9998] pointer-events-auto"
          style={{ x: "-50%" }}
          initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: 10, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
        >
          <div
            className="flex items-center gap-4 px-5 py-3 rounded-xl text-[13px]"
            style={{
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(16px)",
              WebkitBackdropFilter: "blur(16px)",
              boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
            }}
          >
            <span className="text-white/90">Double-click to open</span>
            <span className="text-white/30">|</span>
            <span className="text-white/90">Right-click for options</span>
            <span className="text-white/30">|</span>
            <span className="text-white/90">
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[11px] font-mono">⌘K</kbd> to search
            </span>
            <button
              onClick={() => setVisible(false)}
              className="ml-1 text-white/40 hover:text-white/80 transition-colors"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Dock({
  openWindows,
  windowOrder,
  minimizedWindows,
  onFocus,
  onClose,
}: {
  openWindows: string[];
  windowOrder: string[];
  minimizedWindows: Set<string>;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
}) {
  if (openWindows.length === 0) return null;

  return (
    <motion.div
      className="fixed bottom-4 left-1/2 z-[9997] flex items-center gap-0.5 p-1 rounded-xl"
      style={{
        x: "-50%",
        background: "rgba(255, 255, 255, 0.55)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.06)",
      }}
      initial={{ opacity: 0, y: 40, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <AnimatePresence mode="popLayout">
        {openWindows.map((id) => {
          const isFocused = windowOrder[windowOrder.length - 1] === id;
          const isMinimized = minimizedWindows.has(id);
          return (
            <motion.button
              key={id}
              layout
              className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                isFocused
                  ? "bg-white/80 shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                  : "hover:bg-white/40"
              }`}
              onClick={() => onFocus(id)}
              onContextMenu={(e) => {
                e.preventDefault();
                onClose(id);
              }}
              initial={{ opacity: 0, scale: 0.8, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.8, filter: "blur(4px)" }}
              whileHover={{ y: -2, transition: { type: "spring", stiffness: 400, damping: 25 } }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              aria-label={APP_TITLES[id] || id}
            >
              {/* Active dot */}
              <div
                className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                  isMinimized ? "bg-[#FEBC2E]" : isFocused ? "bg-[#28C840]" : "bg-black/15"
                }`}
              />
              <span className={`text-[12px] font-medium whitespace-nowrap transition-all ${
                isMinimized ? "opacity-40 line-through decoration-black/20" : ""
              } ${isFocused ? "text-[--color-text-primary]" : "text-[--color-text-secondary]"}`}>
                {APP_TITLES[id] || id}
              </span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
}

const MOBILE_SECTIONS = [
  { id: "about-vceezy", label: "What is VCEEZY", desc: "The story and mission", color: "#34D399" },
  { id: "collection-v1", label: "V1 Collection", desc: "The first transmission — 111 pieces", color: "#7ED321" },
  { id: "collection-v2", label: "V2 Collection", desc: "Expansion of the universe — 1000 pieces", color: "#9B59B6" },
  { id: "lost-tapes", label: "Lost Tapes", desc: "Unreleased tracks as NFTs", color: "#1ABC9C" },
  { id: "liftoff", label: "The Liftoff", desc: "Live events", color: "#E74C3C" },
  { id: "about", label: "VCENTE!", desc: "The founder behind VCEEZY", color: "#FBBF24" },
  { id: "team", label: "Team", desc: "The crew", color: "#EF4444" },
  { id: "collection", label: "Collection", desc: "Browse the full NFT collection", color: "#6C5CE7" },
];

function MobileFallback() {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const router = useRouter();

  const content = activeSection ? APP_CONTENT[activeSection] : null;

  return (
    <div className="bg-[--color-bg] min-h-screen">
      {/* Mobile video hero — maintain aspect ratio */}
      <div className="relative">
        <video
          src="/media/vceezy-hero-mobile.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-auto block"
        />
        {/* Gradient fade to content */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[--color-bg] to-transparent" />
      </div>

      <AnimatePresence mode="wait">
        {activeSection ? (
          <motion.div
            key={activeSection}
            className="fixed inset-0 z-[9999] bg-white flex flex-col"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Mobile header */}
            <div
              className="flex items-center h-12 px-4 shrink-0 border-b border-black/[0.04] bg-white"
              style={{ paddingTop: "env(safe-area-inset-top)" }}
            >
              <button
                onClick={() => setActiveSection(null)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[14px] text-[--color-text-secondary] hover:bg-black/[0.04] transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back
              </button>
              <span className="absolute left-0 right-0 text-center text-[14px] font-medium text-[--color-text-primary] pointer-events-none">
                {APP_TITLES[activeSection] || activeSection}
              </span>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-5 py-6 bg-white">
              {content}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="menu"
            className="px-5 py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Section header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[20px] font-medium text-[--color-text-primary] tracking-tight">Explore</h2>
              <ThemeToggle />
            </div>

            {/* Section cards */}
            <div className="space-y-2.5">
              {MOBILE_SECTIONS.map((section, i) => (
                <motion.button
                  key={section.id}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl border border-black/[0.04] text-left transition-colors active:bg-black/[0.02]"
                  style={{ background: "var(--color-bg)" }}
                  onClick={() => {
                    if (section.id === "collection") {
                      router.push("/collection");
                      return;
                    }
                    setActiveSection(section.id);
                  }}
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-[--color-text-primary]">{section.label}</div>
                    <div className="text-[13px] text-[--color-text-muted] truncate">{section.desc}</div>
                  </div>

                  {/* Chevron */}
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-[--color-text-muted] shrink-0">
                    <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
