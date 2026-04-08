"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// --- Dock app definitions ---
type DockAction = "open-finder" | "open-photos" | "open-daw" | "portal";

interface DockApp {
  id: string;
  label: string;
  action: DockAction;
  icon: React.ReactNode;
}

const DOCK_APPS: DockApp[] = [
  {
    id: "finder",
    label: "Finder",
    action: "open-finder",
    icon: (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/images/finder-app-icon.png" alt="Finder" width={64} height={64} className="rounded-[14px]" draggable={false} />
    ),
  },
  {
    id: "photos",
    label: "Photos",
    action: "open-photos",
    icon: (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/images/photos-app-icon.png" alt="Photos" width={64} height={64} className="rounded-[14px]" draggable={false} />
    ),
  },
  {
    id: "daw",
    label: "DAW",
    action: "open-daw",
    icon: (
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
        {/* Step sequencer grid */}
        <rect width="64" height="64" rx="14" fill="#1A1A1A" />
        {/* 4x4 grid of pads */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => {
            const active = (row === 0 && col === 0) || (row === 1 && col === 1) || (row === 2 && col === 2) || (row === 0 && col === 3) || (row === 3 && col === 1);
            return (
              <rect
                key={`${row}-${col}`}
                x={12 + col * 11}
                y={12 + row * 11}
                width="9"
                height="9"
                rx="2"
                fill={active ? "#4AFF7F" : "rgba(255,255,255,0.12)"}
              />
            );
          })
        )}
      </svg>
    ),
  },
  {
    id: "vceezy",
    label: "VCEEZY",
    action: "portal",
    icon: (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/images/vceezy-app-icon.png" alt="VCEEZY" width={64} height={64} className="rounded-[14px]" draggable={false} />
    ),
  },
];

// --- DockIcon ---
interface DockIconProps {
  app: DockApp;
  onClick: (app: DockApp) => void;
  active?: boolean;
}

function DockIcon({ app, onClick, active }: DockIconProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="flex flex-col items-center relative">
      {/* Tooltip label */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            className="absolute -top-12 px-3 py-1 rounded-lg text-[12px] font-medium text-white whitespace-nowrap pointer-events-none"
            style={{
              background: "rgba(30,30,30,0.85)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {app.label}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => onClick(app)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative cursor-pointer flex items-center justify-center"
        style={{ width: 64, height: 64 }}
        animate={{ y: hovered ? -10 : 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        whileTap={{ scale: 0.95, transition: { duration: 0.1 } }}
      >
        <div className="w-full h-full flex items-center justify-center">
          {app.icon}
        </div>
      </motion.button>

      {/* Active indicator dot */}
      <AnimatePresence>
        {active && (
          <motion.div
            className="absolute -bottom-2 rounded-full"
            style={{
              width: 4,
              height: 4,
              background: "white",
              boxShadow: "0 0 6px rgba(255,255,255,0.6)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- MacOSDock component ---
interface MacOSDockProps {
  onOpenFinder: () => void;
  onOpenPhotos: () => void;
  onOpenDAW: () => void;
  onPortalSwitch: () => void;
  activeWindows?: string[];
}

export default function MacOSDock({ onOpenFinder, onOpenPhotos, onOpenDAW, onPortalSwitch, activeWindows = [] }: MacOSDockProps) {
  const handleClick = (app: DockApp) => {
    switch (app.action) {
      case "open-finder":
        onOpenFinder();
        break;
      case "open-photos":
        onOpenPhotos();
        break;
      case "open-daw":
        onOpenDAW();
        break;
      case "portal":
        onPortalSwitch();
        break;
    }
  };

  return (
    <motion.div
      className="fixed bottom-[88px] left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-3 px-4 py-3"
      style={{
        borderRadius: "22px",
        background: "rgba(255,255,255,0.15)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        border: "1px solid rgba(255,255,255,0.25)",
        boxShadow: `
          0 0 0 0.5px rgba(0,0,0,0.04),
          0 8px 32px rgba(0,0,0,0.06),
          inset 0 1px 0 rgba(255,255,255,0.3)
        `,
      }}
      initial={{ y: 80, opacity: 0, filter: "blur(4px)" }}
      animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30, delay: 2 }}
    >
      {DOCK_APPS.map((app) => (
        <DockIcon
          key={app.id}
          app={app}
          onClick={handleClick}
          active={activeWindows.includes(app.id)}
        />
      ))}
    </motion.div>
  );
}
