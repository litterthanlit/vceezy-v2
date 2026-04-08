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
    <svg width="100" height="82" viewBox="0 0 64 52" fill="none">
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
    <div className="w-[50px] h-[50px] sm:w-[82px] sm:h-[82px] rounded-[12px] sm:rounded-[18px] overflow-hidden flex-shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/discord-icon.webp" alt="Discord" className="w-full h-full object-cover" draggable={false} />
    </div>
  );
}

function XFolderIcon() {
  return (
    <div className="w-[50px] h-[50px] sm:w-[82px] sm:h-[82px] rounded-[12px] sm:rounded-[18px] overflow-hidden flex-shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/x-icon.png" alt="X" className="w-[90%] h-[90%] object-contain m-auto" draggable={false} />
    </div>
  );
}

function SidebarVceezyIcon({ color = "white" }: { color?: string; active?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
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
      width="22"
      height="22"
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
      width="22"
      height="22"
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
    <svg width="22" height="22" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke={color} strokeWidth="1" />
      <ellipse cx="7" cy="7" rx="2.5" ry="5.5" stroke={color} strokeWidth="1" />
      <line x1="1.5" y1="7" x2="12.5" y2="7" stroke={color} strokeWidth="1" />
    </svg>
  );
}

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
            className="w-[88vw] h-[55vh] rounded-[14px] sm:w-[96vw] sm:max-w-[1380px] sm:h-[88vh] sm:max-h-[980px] overflow-hidden flex flex-col select-none pointer-events-auto"
            style={{
              background: "rgba(30, 30, 30, 0.88)",
              backdropFilter: "blur(24px) saturate(1.2)",
              WebkitBackdropFilter: "blur(24px) saturate(1.2)",
              boxShadow:
                "0 8px 32px rgba(0,0,0,0.35), inset 0 0.5px 0 rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.12)",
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
          {/* Main layout: sidebar (full height) | right column               */}
          {/* ----------------------------------------------------------------- */}
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar — full height, hidden on mobile */}
            <div
              className="hidden sm:flex w-[216px] shrink-0 flex-col overflow-y-auto"
              style={{
                background: "rgba(0,0,0,0.2)",
                borderRight: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              {/* Traffic lights in sidebar top */}
              <div className="flex items-center gap-2 px-5 pt-5 pb-4 shrink-0 cursor-grab active:cursor-grabbing" onPointerDown={handleTitlePointerDown}>
                <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 cursor-pointer" aria-label="Close" />
                <button onClick={onMinimize} className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 cursor-pointer" aria-label="Minimize" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
              </div>

              <div className="px-3 pb-4 flex-1">
                <div className="text-[11px] font-medium text-white/30 uppercase tracking-wider px-3 mb-2">
                  Favourites
                </div>
              {SIDEBAR_ITEMS.map((item) => {
                const IconComponent = SIDEBAR_ICON_COMPONENTS[item.id];
                const isActive = activeTab === item.id;
                const iconColor = isActive ? "#0A84FF" : "white";
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSearch("");
                    }}
                    className={`group/sb w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[15px] text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#0A84FF]/15 text-[#0A84FF]"
                        : "hover:bg-[#0A84FF]/10"
                    }`}
                  >
                    <span className="w-[22px] h-[22px] flex items-center justify-center shrink-0 group-hover/sb:[&_svg]:stroke-[#0A84FF] group-hover/sb:[&_svg_*]:stroke-[#0A84FF]">
                      <IconComponent active={isActive} color={iconColor} />
                    </span>
                    <span className={isActive ? "" : "text-white/80 group-hover/sb:text-[#0A84FF]"}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
              </div>
            </div>

            {/* Right column — title bar + content + bottom bar */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Mobile: traffic lights + tab bar */}
              <div className="sm:hidden shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
                <div className="flex items-center gap-2 px-4 pt-4 pb-2">
                  <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] cursor-pointer" aria-label="Close" />
                  <button onClick={onMinimize} className="w-3 h-3 rounded-full bg-[#FEBC2E] cursor-pointer" aria-label="Minimize" />
                  <div className="w-3 h-3 rounded-full bg-[#28C840]" />
                  <span className="ml-2 text-[14px] text-white font-semibold">Desktop</span>
                </div>
                <div className="flex px-2 pb-1">
                  {SIDEBAR_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => { setActiveTab(item.id); setSearch(""); }}
                      className={`flex-1 py-1.5 text-[11px] font-medium text-center rounded-md transition-colors ${
                        activeTab === item.id ? "text-[#0A84FF] bg-[#0A84FF]/10" : "text-white/50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title bar (desktop only) */}
              <div
                className="hidden sm:block shrink-0 cursor-grab active:cursor-grabbing"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  borderBottom: "1px solid rgba(255,255,255,0.12)",
                }}
                onPointerDown={handleTitlePointerDown}
              >
                <div className="flex items-center h-[48px] px-5">
                  {/* Back/Forward arrows */}
                  <div className="flex items-center gap-3 shrink-0">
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

                  {/* Title */}
                  <span className="ml-4 text-[16px] text-white font-semibold pointer-events-none">
                    Desktop
                  </span>

                  <div className="flex-1" />

                  {/* Search */}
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
                      className="bg-transparent text-[14px] text-white/60 placeholder:text-white/35 outline-none w-24 font-sans"
                    />
                  </div>
                </div>

                {/* Back/Forward label */}
                <div className="flex items-center h-[18px] px-5 pb-1">
                  <div className="text-[10px] text-white/20 tracking-wide">Back/Forward</div>
                </div>
              </div>

              {/* Main content */}
              <div
                className="flex-1 overflow-y-auto"
                style={{ background: "rgba(255,255,255,0.03)" }}
              >
              {/* ---- Vceezy tab ---- */}
              {activeTab === "vceezy" && (
                <div className="p-4 sm:p-7">
                  <div className="text-[12px] sm:text-[14px] text-white/40 font-medium mb-3 sm:mb-5">
                    Folders
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1 sm:gap-4">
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
                          className="flex flex-col items-center gap-1 sm:gap-2 p-2 sm:p-3 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer group"
                        >
                          <div className="w-[60px] h-[50px] sm:w-[100px] sm:h-[82px] flex items-center justify-center">
                            <div className="w-full h-full [&>svg]:w-full [&>svg]:h-full"><BlueFolderIcon /></div>
                          </div>
                          <span className="text-[11px] sm:text-[15px] font-medium text-white/80 text-center leading-tight px-1.5 sm:px-2.5 py-0.5 rounded group-hover:bg-[#0A84FF] group-hover:text-white transition-colors">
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

          {/* Bottom bar — two rows */}
          <div
            className="shrink-0 text-[12px] text-white/40"
            style={{
              background: "rgba(0,0,0,0.12)",
              borderTop: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            {/* Row 1: Breadcrumb */}
            <div className="flex items-center gap-1.5 h-7 px-5">
              {/* Blue cloud icon */}
              <svg width="14" height="11" viewBox="0 0 14 11" fill="none">
                <path d="M11.2 4.5a3.5 3.5 0 00-6.7-1A2.5 2.5 0 002.5 6 2.5 2.5 0 005 8.5h6.5a2 2 0 00.7-3.9z" fill="#0A84FF" />
              </svg>
              <span>iCloud Drive</span>
              <span className="text-white/25">&gt;</span>
              {/* Blue folder icon */}
              <svg width="14" height="12" viewBox="0 0 14 12" fill="none">
                <path d="M1 3a1 1 0 011-1h3.5l1 1H12a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V3z" fill="#0A84FF" />
              </svg>
              <span>{activeTab === "vceezy" ? "Desktop" : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</span>
            </div>
            {/* Row 2: Item count + slider */}
            <div className="flex items-center justify-center h-7 px-5 border-t border-white/[0.06]">
              <span className="flex-1" />
              <span className="text-[11px] text-white/35">
                {activeTab === "vceezy" ? `${folderCount} items, 1.74 TB available on iCloud` : ""}
              </span>
              <div className="flex-1 flex justify-end">
                {/* macOS-style slider */}
                <div className="flex items-center w-[80px] h-[4px] rounded-full relative" style={{ background: "rgba(255,255,255,0.1)" }}>
                  <div className="h-full rounded-full" style={{ width: "65%", background: "#0A84FF" }} />
                  <div
                    className="absolute"
                    style={{
                      width: 22,
                      height: 14,
                      borderRadius: 7,
                      left: "calc(65% - 11px)",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "linear-gradient(180deg, #F0F0F0 0%, #C8C8C8 100%)",
                      border: "0.5px solid rgba(0,0,0,0.15)",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.2)",
                    }}
                  />
                </div>
              </div>
            </div>
          </div> {/* closes bottom bar */}
            </div> {/* closes right column */}
          </div> {/* closes flex row */}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
