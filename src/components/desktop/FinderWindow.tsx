"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface FinderWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSection: (id: string) => void;
}

const SIDEBAR_FAVORITES = [
  { id: "desktop", label: "Desktop", icon: "desktop" },
  { id: "gallery", label: "Gallery", icon: "gallery" },
  { id: "liftoff", label: "Liftoff", icon: "folder" },
  { id: "merch", label: "Merch", icon: "folder" },
];

const FOLDERS = [
  { id: "about-vceezy", label: "What is VCEEZY" },
  { id: "history", label: "History" },
  { id: "collection-v1", label: "V1" },
  { id: "collection-v2", label: "V2" },
  { id: "liftoff", label: "Liftoff" },
  { id: "lost-tapes", label: "Lost Tapes" },
  { id: "team", label: "Team" },
];

const SOCIAL_APPS = [
  {
    id: "discord",
    label: "Discord",
    href: "https://discord.gg/mTTGvTYKaQ",
    icon: (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="9" fill="#5865F2" />
        <path d="M27.1 14.5a16.5 16.5 0 00-4.1-1.3.06.06 0 00-.07.03c-.18.32-.37.73-.51 1.06a15.2 15.2 0 00-4.6 0 10.6 10.6 0 00-.52-1.06.06.06 0 00-.06-.03c-1.43.25-2.8.68-4.11 1.3a.06.06 0 00-.03.02C10.6 18.3 9.9 22 10.24 25.65a.07.07 0 00.03.05 16.6 16.6 0 005.02 2.54.06.06 0 00.07-.02c.39-.53.73-1.09 1.03-1.68a.06.06 0 00-.03-.09 10.9 10.9 0 01-1.57-.75.06.06 0 01-.01-.1c.1-.08.21-.16.32-.25a.06.06 0 01.06-.01c3.29 1.5 6.85 1.5 10.1 0a.06.06 0 01.07.01c.1.08.21.17.31.25a.06.06 0 01 0 .1c-.5.3-1.02.54-1.57.75a.06.06 0 00-.04.09c.3.59.65 1.15 1.03 1.68a.06.06 0 00.07.02 16.5 16.5 0 005.03-2.54.06.06 0 00.02-.05c.4-4.13-.67-7.72-2.82-10.9a.05.05 0 00-.03-.03zM16.7 24c-.94 0-1.72-.87-1.72-1.93s.76-1.93 1.72-1.93c.97 0 1.74.88 1.72 1.93 0 1.06-.76 1.93-1.72 1.93zm6.36 0c-.95 0-1.72-.87-1.72-1.93s.76-1.93 1.72-1.93c.96 0 1.73.88 1.72 1.93 0 1.06-.76 1.93-1.72 1.93z" fill="white" />
      </svg>
    ),
  },
  {
    id: "x",
    label: "X",
    href: "https://x.com/VceezyNFT",
    icon: (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="9" fill="#000" />
        <path d="M24.3 12h2.56l-5.6 6.4L28 28h-5.16l-4.03-5.27L14.2 28H11.63l5.98-6.84L11.4 12h5.3l3.65 4.82L24.3 12zm-.9 14.37h1.42L16.1 13.46h-1.52l8.82 12.91z" fill="white" />
      </svg>
    ),
  },
];

// Blue folder icon SVG
function FolderIcon() {
  return (
    <svg width="64" height="56" viewBox="0 0 64 56" fill="none">
      {/* Folder back */}
      <path d="M4 10C4 7.79 5.79 6 8 6h14l6 6h28c2.21 0 4 1.79 4 4v30c0 2.21-1.79 4-4 4H8c-2.21 0-4-1.79-4-4V10z" fill="#5AC8FA" />
      {/* Folder front */}
      <path d="M2 18c0-2.21 1.79-4 4-4h52c2.21 0 4 1.79 4 4v30c0 2.21-1.79 4-4 4H6c-2.21 0-4-1.79-4-4V18z" fill="#56B4E8" />
      {/* Highlight */}
      <path d="M2 18c0-2.21 1.79-4 4-4h52c2.21 0 4 1.79 4 4v2H2v-2z" fill="white" fillOpacity="0.15" />
    </svg>
  );
}

export default function FinderWindow({ isOpen, onClose, onOpenSection }: FinderWindowProps) {
  const [activeSidebar, setActiveSidebar] = useState("desktop");

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <motion.div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />

          {/* Finder window */}
          <motion.div
            className="relative w-[90vw] max-w-3xl max-h-[80vh] rounded-xl overflow-hidden flex flex-col"
            style={{
              background: "#1E1E1E",
              boxShadow: "0 16px 70px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(255,255,255,0.1)",
            }}
            initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Title bar */}
            <div className="flex items-center h-12 px-4 shrink-0 border-b border-white/[0.06]" style={{ background: "#2A2A2A" }}>
              {/* Traffic lights */}
              <div className="flex items-center gap-2">
                <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer" aria-label="Close" />
                <div className="w-3 h-3 rounded-full bg-[#FEBC2E] cursor-default" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
              </div>

              {/* Nav arrows */}
              <div className="flex items-center gap-1 ml-4">
                <button className="text-white/30 hover:text-white/50 transition-colors cursor-default">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </button>
                <button className="text-white/30 hover:text-white/50 transition-colors cursor-default">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </button>
              </div>

              {/* Title */}
              <span className="flex-1 text-center text-[13px] text-white/80 font-medium">Desktop</span>

              {/* Search */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/[0.06]">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="5" cy="5" r="3.5" stroke="white" strokeOpacity="0.4" strokeWidth="1" />
                  <path d="M8 8l2.5 2.5" stroke="white" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
                </svg>
                <span className="text-[11px] text-white/30">Search</span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex items-center h-7 px-4 border-b border-white/[0.04] text-[11px] text-white/40" style={{ background: "#252525" }}>
              <span>Back/Forward</span>
            </div>

            {/* Main content area */}
            <div className="flex flex-1 overflow-hidden">
              {/* Sidebar */}
              <div className="w-36 shrink-0 border-r border-white/[0.06] py-3 px-2 overflow-y-auto" style={{ background: "#1A1A1A" }}>
                <div className="text-[10px] font-medium text-white/30 uppercase tracking-wider px-2 mb-2">Favourites</div>
                {SIDEBAR_FAVORITES.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveSidebar(item.id)}
                    className={`w-full flex items-center gap-2 px-2 py-1 rounded text-[12px] text-left transition-colors ${
                      activeSidebar === item.id ? "bg-[#3478F6] text-white" : "text-white/60 hover:bg-white/[0.04]"
                    }`}
                  >
                    {item.icon === "desktop" && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="1" fill="none" /><path d="M5 12h4M7 10v2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" /></svg>
                    )}
                    {item.icon === "gallery" && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1" fill="none" /><circle cx="4.5" cy="5.5" r="1.5" stroke="currentColor" strokeWidth="0.8" fill="none" /><path d="M1 10l3-3 2 1.5 3-4 4 5" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" /></svg>
                    )}
                    {item.icon === "folder" && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 4c0-.6.4-1 1-1h3l1.5 1.5H12c.6 0 1 .4 1 1V11c0 .6-.4 1-1 1H2c-.6 0-1-.4-1-1V4z" fill="#5AC8FA" /></svg>
                    )}
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Folder grid */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="text-[11px] text-white/30 font-medium uppercase tracking-wider mb-4">Folders</div>
                <div className="grid grid-cols-5 gap-4 mb-8">
                  {FOLDERS.map((folder) => (
                    <button
                      key={folder.id}
                      onClick={() => onOpenSection(folder.id)}
                      className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="w-16 h-14 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <FolderIcon />
                      </div>
                      <span className="text-[11px] text-white/70 text-center leading-tight">{folder.label}</span>
                    </button>
                  ))}
                </div>

                {/* Social apps */}
                <div className="grid grid-cols-5 gap-4">
                  {SOCIAL_APPS.map((app) => (
                    <a
                      key={app.id}
                      href={app.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="w-10 h-10 group-hover:scale-105 transition-transform">
                        {app.icon}
                      </div>
                      <span className="text-[11px] text-white/70 text-center leading-tight">{app.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Status bar */}
            <div className="flex items-center justify-between h-6 px-4 border-t border-white/[0.04] text-[10px] text-white/25" style={{ background: "#1E1E1E" }}>
              <span>{FOLDERS.length + SOCIAL_APPS.length} items</span>
              <div className="flex items-center gap-2">
                <div className="w-12 h-1 rounded-full bg-white/10">
                  <div className="w-8 h-1 rounded-full bg-[#3478F6]" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
