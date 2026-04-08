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
  {
    id: "discord",
    label: "Discord",
    type: "link" as const,
    href: "https://discord.gg/mTTGvTYKaQ",
  },
  {
    id: "x",
    label: "X",
    type: "link" as const,
    href: "https://x.com/VceezyNFT",
  },
];

type SidebarTab = "vceezy" | "gallery" | "merch";

const SIDEBAR_ITEMS: { id: SidebarTab; label: string }[] = [
  { id: "vceezy", label: "Vceezy" },
  { id: "gallery", label: "Gallery" },
  { id: "merch", label: "Merch" },
];

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

function BlueFolderIcon() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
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
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="0" y="0" width="64" height="52" rx="8" fill="#5865F2" />
      <path
        d="M41.1 17.5a24 24 0 00-6-1.9.09.09 0 00-.1.05c-.26.47-.55 1.07-.75 1.55a22.2 22.2 0 00-6.7 0 15.5 15.5 0 00-.76-1.55.09.09 0 00-.1-.05 24 24 0 00-6 1.9.08.08 0 00-.04.03C16.8 24.1 15.8 30.4 16.3 36.65a.1.1 0 00.04.07A24 24 0 0023.6 40.4a.09.09 0 00.1-.03c.57-.78 1.07-1.6 1.5-2.45a.09.09 0 00-.05-.13 15.9 15.9 0 01-2.3-1.1.09.09 0 01-.01-.15c.15-.12.31-.24.46-.36a.09.09 0 01.1-.01c4.8 2.2 10 2.2 14.7 0a.09.09 0 01.1.01c.15.12.31.24.46.37a.09.09 0 01 0 .14c-.73.43-1.5.8-2.3 1.1a.09.09 0 00-.05.13c.44.85.94 1.67 1.5 2.45a.09.09 0 00.1.03 24 24 0 007.3-3.7.09.09 0 00.04-.07c.58-6.02-.98-11.25-4.12-15.89a.07.07 0 00-.04-.03zM24.7 34c-1.37 0-2.5-1.26-2.5-2.81s1.1-2.81 2.5-2.81c1.41 0 2.53 1.28 2.5 2.81 0 1.55-1.1 2.81-2.5 2.81zm9.26 0c-1.37 0-2.5-1.26-2.5-2.81s1.1-2.81 2.5-2.81 2.53 1.28 2.5 2.81c0 1.55-1.1 2.81-2.5 2.81z"
        fill="white"
      />
    </svg>
  );
}

function XFolderIcon() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="0" y="0" width="64" height="52" rx="8" fill="#000" />
      <path
        d="M39.3 14h3.74l-8.17 9.34L44.5 38h-7.53l-5.88-7.69L24.6 38h-3.74l8.73-9.98L20.3 14h7.72l5.32 7.03L39.3 14zm-1.31 21.56h2.07L25.3 16.13h-2.22l14.91 19.43z"
        fill="white"
      />
    </svg>
  );
}

function SidebarVceezyIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#0A84FF" : "#6B6B6B";
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
    >
      <rect x="1" y="2" width="12" height="8" rx="1" stroke={color} strokeWidth="1" fill="none" />
      <path d="M5 12h4M7 10v2" stroke={color} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function SidebarGalleryIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#30D158" : "#6B6B6B";
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
    >
      <rect x="1" y="2" width="12" height="10" rx="1.5" stroke={color} strokeWidth="1" fill="none" />
      <circle cx="4.5" cy="5.5" r="1.5" stroke={color} strokeWidth="0.8" fill="none" />
      <path d="M1 10l3-3 2 1.5 3-4 4 5" stroke={color} strokeWidth="0.8" strokeLinejoin="round" />
    </svg>
  );
}

function SidebarMerchIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#FF9F0A" : "#6B6B6B";
  return (
    <svg
      width="14"
      height="14"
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

const SIDEBAR_ICON_COMPONENTS: Record<
  SidebarTab,
  React.FC<{ active?: boolean }>
> = {
  vceezy: SidebarVceezyIcon,
  gallery: SidebarGalleryIcon,
  merch: SidebarMerchIcon,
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
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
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
    if (folder.type === "link" && "href" in folder) {
      window.open(folder.href, "_blank", "noopener,noreferrer");
    } else {
      onOpenFolder(folder.id);
    }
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
            className="w-[92vw] max-w-[960px] h-[78vh] max-h-[680px] rounded-2xl overflow-hidden flex flex-col select-none pointer-events-auto"
            style={{
              background: "rgba(30, 30, 30, 0.65)",
              backdropFilter: "blur(60px) saturate(1.8)",
              WebkitBackdropFilter: "blur(60px) saturate(1.8)",
              boxShadow:
                "0 12px 48px rgba(0,0,0,0.4), 0 0 0 0.5px rgba(255,255,255,0.12), inset 0 0.5px 0 rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.08)",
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
            className="flex items-center h-12 px-4 shrink-0 cursor-grab active:cursor-grabbing"
            style={{
              background: "rgba(255,255,255,0.04)",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
            onPointerDown={handleTitlePointerDown}
          >
            {/* Traffic lights */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onClose}
                className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer"
                aria-label="Close"
              />
              <button
                onClick={onMinimize}
                className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 transition-all cursor-pointer"
                aria-label="Minimize"
              />
              <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
            </div>

            {/* Nav arrows (decorative) */}
            <div className="flex items-center gap-1 ml-4 shrink-0">
              <span className="text-white/20 cursor-default">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M10 4L6 8l4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="text-white/20 cursor-default">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M6 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </div>

            {/* Title */}
            <span className="flex-1 text-center text-[13px] text-white/60 font-medium pointer-events-none">
              Desktop
            </span>

            {/* Search field */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/[0.08] shrink-0">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <circle
                  cx="5"
                  cy="5"
                  r="3.5"
                  stroke="white"
                  strokeOpacity="0.3"
                  strokeWidth="1"
                />
                <path
                  d="M8 8l2.5 2.5"
                  stroke="white"
                  strokeOpacity="0.3"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="bg-transparent text-[11px] text-white/60 placeholder:text-white/25 outline-none w-20 font-sans"
              />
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
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSearch("");
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] text-left transition-colors ${
                      isActive
                        ? "bg-white/10 text-white"
                        : "text-white/50 hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="w-[14px] h-[14px] flex items-center justify-center shrink-0">
                      <IconComponent active={isActive} />
                    </span>
                    {item.label}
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
                  <div className="text-[11px] text-white/25 font-medium uppercase tracking-wider mb-4">
                    Folders
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {filteredFolders.map((folder, i) => {
                      const isDiscord = folder.id === "discord";
                      const isX = folder.id === "x";

                      return (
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
                          className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer group"
                        >
                          <div className="w-16 h-[52px] flex items-center justify-center">
                            {isDiscord ? (
                              <DiscordFolderIcon />
                            ) : isX ? (
                              <XFolderIcon />
                            ) : (
                              <BlueFolderIcon />
                            )}
                          </div>
                          <span className="text-[11px] text-white/60 text-center leading-tight">
                            {folder.label}
                          </span>
                        </motion.button>
                      );
                    })}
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
            </div>
          </div>

          {/* ----------------------------------------------------------------- */}
          {/* Bottom bar (Vceezy view only)                                     */}
          {/* ----------------------------------------------------------------- */}
          {activeTab === "vceezy" && (
            <div
              className="flex items-center justify-between h-6 px-4 text-[10px] text-white/25 shrink-0"
              style={{
                background: "rgba(0,0,0,0.15)",
                borderTop: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <span>iCloud Drive &gt; Desktop</span>
              <span>{folderCount} items</span>
            </div>
          )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
