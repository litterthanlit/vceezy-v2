"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import MerchMacOS from "./MerchMacOS";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FinderWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onOpenFolder: (folderId: string) => void;
  onMouseDown: () => void;
  style?: React.CSSProperties;
  initialTab?: "vceezy" | "gallery" | "merch";
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const FINDER_FOLDERS = [
  { id: "about-vceezy", label: "What is VCEEZY", type: "folder" as const },
  { id: "history", label: "History", type: "folder" as const },
  { id: "collection-v1", label: "V1", type: "folder" as const },
  { id: "collection-v2", label: "V2", type: "folder" as const },
  { id: "liftoff", label: "Liftoff", type: "folder" as const },
  { id: "lost-tapes", label: "Lost Tapes", type: "folder" as const },
  { id: "team", label: "Team", type: "folder" as const },
];

const SOCIAL_LINKS = [
  { id: "discord", label: "Discord", href: "https://discord.gg/mTTGvTYKaQ" },
  { id: "x", label: "X", href: "https://x.com/VceezyNFT" },
];

type SidebarTab = "vceezy" | "gallery" | "merch" | "socials";

const SIDEBAR_ITEMS: { id: SidebarTab; label: string; section?: string }[] = [
  { id: "vceezy", label: "Vceezy" },
  { id: "gallery", label: "Gallery" },
  { id: "merch", label: "Merch" },
  { id: "socials", label: "Socials" },
];

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

function BlueFolderIcon() {
  return (
    <svg width="83" height="68" viewBox="0 0 64 52" fill="none">
      <path
        d="M2 8a4 4 0 014-4h16l4 4h32a4 4 0 014 4v32a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"
        fill="#5AB2FF"
      />
      <path
        d="M2 14h60v30a4 4 0 01-4 4H6a4 4 0 01-4-4V14z"
        fill="#60BFFF"
      />
      <path d="M2 14h60v2H2z" fill="rgba(255,255,255,0.2)" />
    </svg>
  );
}

function DiscordFolderIcon() {
  return (
    <div className="w-[68px] h-[68px] rounded-[16px] overflow-hidden flex-shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/discord-icon.webp" alt="Discord" className="w-full h-full object-cover" draggable={false} />
    </div>
  );
}

function XFolderIcon() {
  return (
    <div className="w-[68px] h-[68px] rounded-[16px] overflow-hidden flex-shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/x-icon.png" alt="X" className="w-[90%] h-[90%] object-contain m-auto" draggable={false} />
    </div>
  );
}

function SidebarVceezyIcon({ color = "white" }: { color?: string; active?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 14 14"
      fill="none"
    >
      <rect x="1" y="2" width="12" height="8" rx="1" stroke={color} strokeWidth="1" fill="none" />
      <path d="M5 12h4M7 10v2" stroke={color} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function SidebarGalleryIcon({ color = "white" }: { color?: string; active?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 14 14"
      fill="none"
    >
      <rect x="1" y="2" width="12" height="10" rx="1.5" stroke={color} strokeWidth="1" fill="none" />
      <circle cx="4.5" cy="5.5" r="1.5" stroke={color} strokeWidth="0.8" fill="none" />
      <path d="M1 10l3-3 2 1.5 3-4 4 5" stroke={color} strokeWidth="0.8" strokeLinejoin="round" />
    </svg>
  );
}

function SidebarMerchIcon({ color = "white" }: { color?: string; active?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 14 14"
      fill="none"
    >
      <path
        d="M2 4l1.5-2h7L12 4M2 4v7.5a1 1 0 001 1h8a1 1 0 001-1V4M2 4h10M5 6.5v1"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function SidebarSocialsIcon({ color = "white" }: { color?: string; active?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke={color} strokeWidth="1" />
      <ellipse cx="7" cy="7" rx="2.5" ry="5.5" stroke={color} strokeWidth="1" />
      <line x1="1.5" y1="7" x2="12.5" y2="7" stroke={color} strokeWidth="1" />
    </svg>
  );
}

// Active colors per tab
const SIDEBAR_ACTIVE_COLORS: Record<SidebarTab, string> = {
  vceezy: "#0A84FF",
  gallery: "#30D158",
  merch: "#FF9F0A",
  socials: "#5865F2",
};

const SIDEBAR_ICON_COMPONENTS: Record<
  SidebarTab,
  React.FC<{ active?: boolean; color?: string }>
> = {
  vceezy: SidebarVceezyIcon,
  gallery: SidebarGalleryIcon,
  merch: SidebarMerchIcon,
  socials: SidebarSocialsIcon,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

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
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });

  // Sync activeTab when parent changes initialTab (e.g. dock Photos icon)
  // Always sync — even if Finder is already open on a different tab
  useEffect(() => {
    setActiveTab(initialTab);
    setSearch("");
  }, [initialTab]);

  // Reset position when window opens
  useEffect(() => {
    if (isOpen) setPos({ x: 0, y: 0 });
  }, [isOpen]);

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest("input")) return;
    e.preventDefault();
    onMouseDown();
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };

    const onMove = (ev: PointerEvent) => {
      setPos({
        x: dragRef.current.origX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (ev.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const filteredFolders = FINDER_FOLDERS.filter((f) =>
    f.label.toLowerCase().includes(search.toLowerCase()),
  );

  const folderCount = filteredFolders.length;

  function handleFolderClick(folder: (typeof FINDER_FOLDERS)[number]) {
    onOpenFolder(folder.id);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[9995] flex items-center justify-center pointer-events-none"
          style={style}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full h-full sm:w-[94vw] sm:max-w-[1152px] sm:h-[82vh] sm:max-h-[816px] sm:rounded-[14px] overflow-hidden flex flex-col select-none pointer-events-auto"
            style={{
              background: "rgba(30, 30, 30, 0.88)",
              backdropFilter: "blur(24px) saturate(1.2)",
              WebkitBackdropFilter: "blur(24px) saturate(1.2)",
              boxShadow:
                "0 8px 32px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.06)",
              x: pos.x,
              y: pos.y,
            }}
            initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onMouseDown={onMouseDown}
          >
          {/* ----------------------------------------------------------------- */}
          {/* Title bar                                                         */}
          {/* ----------------------------------------------------------------- */}
          <div
            className="shrink-0 cursor-grab active:cursor-grabbing"
            style={{
              background: "rgba(255,255,255,0.02)",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}
            onPointerDown={handleTitlePointerDown}
          >
            {/* Row 1: traffic lights + arrows + title + search */}
            <div className="flex items-center h-[40px] px-4">
              {/* Traffic lights */}
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 cursor-pointer" aria-label="Close" />
                <button onClick={onMinimize} className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 cursor-pointer" aria-label="Minimize" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
              </div>

              {/* Back/Forward — simple chevrons, no bg */}
              <div className="flex items-center gap-3 ml-6 shrink-0">
                <span className="text-white/40 cursor-default">
                  <svg width="10" height="16" viewBox="0 0 10 16" fill="none">
                    <path d="M8 2L2 8l6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="text-white/40 cursor-default">
                  <svg width="10" height="16" viewBox="0 0 10 16" fill="none">
                    <path d="M2 2l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>

              {/* Title — bold, left of center (pushed by arrows) */}
              <span className="ml-4 text-[14px] text-white font-semibold pointer-events-none">
                Desktop
              </span>

              {/* Spacer */}
              <div className="flex-1" />

              {/* Search — minimal, just icon + text, no border */}
              <div className="flex items-center gap-1.5 shrink-0 cursor-text" onClick={(e) => { e.stopPropagation(); (e.currentTarget.querySelector("input") as HTMLInputElement)?.focus(); }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="5" cy="5" r="3.5" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" />
                  <path d="M7.5 7.5l2.5 2.5" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="bg-transparent text-[13px] text-white/60 placeholder:text-white/35 outline-none w-20 font-sans"
                />
              </div>
            </div>

            {/* Row 2: "Back/Forward" label under arrows */}
            <div className="flex items-center h-[16px] px-4 pb-1">
              <div className="ml-[52px] text-[9px] text-white/20 tracking-wide">Back/Forward</div>
            </div>
          </div>

          {/* ----------------------------------------------------------------- */}
          {/* Body: sidebar + content                                           */}
          {/* ----------------------------------------------------------------- */}
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <div
              className="w-[180px] shrink-0 py-3 px-2 overflow-y-auto"
              style={{
                background: "rgba(0,0,0,0.2)",
                borderRight: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div className="text-[10px] font-medium text-white/30 uppercase tracking-wider px-2 mb-2">
                Favourites
              </div>
              {SIDEBAR_ITEMS.map((item) => {
                const IconComponent = SIDEBAR_ICON_COMPONENTS[item.id];
                const isActive = activeTab === item.id;
                const activeColor = SIDEBAR_ACTIVE_COLORS[item.id];
                const iconColor = isActive ? activeColor : "white";
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSearch("");
                    }}
                    className={`group/sb w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-white/[0.08]"
                        : "hover:bg-[#0A84FF]/10"
                    }`}
                    style={isActive ? { color: activeColor } : undefined}
                  >
                    <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0 group-hover/sb:[&_svg]:stroke-[#0A84FF] group-hover/sb:[&_svg_*]:stroke-[#0A84FF]">
                      <IconComponent active={isActive} color={iconColor} />
                    </span>
                    <span className={isActive ? "" : "text-white/80 group-hover/sb:text-[#0A84FF]"}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Main content */}
            <div
              className="flex-1 overflow-y-auto"
              style={{ background: "rgba(255,255,255,0.03)" }}
            >
              {/* ---- Vceezy tab ---- */}
              {activeTab === "vceezy" && (
                <div className="p-6">
                  <div className="text-[12px] text-white/40 font-medium mb-4">
                    Folders
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-4">
                    {filteredFolders.map((folder, i) => (
                        <motion.button
                          key={folder.id}
                          initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          transition={{
                            type: "spring",
                            stiffness: 100,
                            damping: 30,
                            delay: i * 0.08,
                          }}
                          whileHover={{
                            y: -4,
                            transition: {
                              type: "spring",
                              stiffness: 300,
                              damping: 20,
                            },
                          }}
                          onClick={() => handleFolderClick(folder)}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer group"
                        >
                          <div className="w-[83px] h-[68px] flex items-center justify-center">
                            <BlueFolderIcon />
                          </div>
                          <span className="text-[13px] font-medium text-white/80 text-center leading-tight px-2 py-0.5 rounded group-hover:bg-[#0A84FF] group-hover:text-white transition-colors">
                            {folder.label}
                          </span>
                        </motion.button>
                    ))}
                  </div>

                  {filteredFolders.length === 0 && (
                    <div className="flex items-center justify-center py-16 text-white/25 text-sm">
                      No folders match &ldquo;{search}&rdquo;
                    </div>
                  )}
                </div>
              )}

              {/* ---- Gallery tab ---- */}
              {activeTab === "gallery" && (
                <div className="flex flex-col items-center justify-center h-full text-center px-6">
                  <div className="text-4xl mb-4">📷</div>
                  <h3 className="text-lg font-medium text-white/70 mb-2">
                    Coming Soon
                  </h3>
                  <p className="text-sm text-white/35 max-w-sm leading-relaxed">
                    The Gallery will showcase community art, collectible
                    previews, and exclusive visual content.
                  </p>
                </div>
              )}

              {/* ---- Merch tab ---- */}
              {activeTab === "merch" && <MerchMacOS />}

              {/* ---- Socials tab ---- */}
              {activeTab === "socials" && (
                <div className="p-6 space-y-3">
                  {SOCIAL_LINKS.map((link) => (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/[0.04] transition-colors group"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                        {link.id === "discord" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src="/images/discord-icon.webp" alt="Discord" className="w-full h-full object-cover" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src="/images/x-icon.png" alt="X" className="w-[90%] h-[90%] object-contain m-auto" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white/80 group-hover:text-white transition-colors">{link.label}</div>
                        <div className="text-xs text-white/30">{link.id === "discord" ? "Join the community" : "Follow @VceezyNFT"}</div>
                      </div>
                      <svg className="ml-auto text-white/20 group-hover:text-white/40 transition-colors" width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ----------------------------------------------------------------- */}
          {/* Bottom bar                                                        */}
          {/* ----------------------------------------------------------------- */}
          <div
            className="flex items-center justify-between h-7 px-4 text-[10px] text-white/30 shrink-0"
            style={{
              background: "rgba(0,0,0,0.12)",
              borderTop: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            {/* Breadcrumb */}
            <div className="flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="5" cy="5" r="3.5" fill="#0A84FF" fillOpacity="0.6" />
              </svg>
              <span>iCloud Drive</span>
              <span className="text-white/15">&gt;</span>
              <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                <rect x="1" y="2" width="8" height="6" rx="1" fill="white" fillOpacity="0.25" />
              </svg>
              <span>{activeTab === "vceezy" ? "Desktop" : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</span>
            </div>

            {/* Item count */}
            <span>{activeTab === "vceezy" ? `${folderCount} items` : ""}</span>

            {/* Icon size slider (decorative) */}
            <div className="flex items-center gap-2">
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                <rect width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                <rect x="4" y="0" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                <rect x="0" y="4" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                <rect x="4" y="4" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
              </svg>
              <div className="w-16 h-1 rounded-full bg-white/10 relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#0A84FF]" />
              </div>
            </div>
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
