"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "framer-motion";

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
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        {/* macOS Finder — iconic two-tone face */}
        <defs>
          <linearGradient id="dock-finder-bg" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#68C8ED" />
            <stop offset="100%" stopColor="#1A73E8" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="11" fill="url(#dock-finder-bg)" />
        {/* Two-tone face split — left light, right dark */}
        <clipPath id="dock-finder-clip">
          <rect x="8" y="8" width="32" height="32" rx="4" />
        </clipPath>
        <g clipPath="url(#dock-finder-clip)">
          {/* Left half — lighter blue face */}
          <rect x="8" y="8" width="16" height="32" fill="rgba(255,255,255,0.2)" />
          {/* Right half — darker */}
          <rect x="24" y="8" width="16" height="32" fill="rgba(0,0,0,0.15)" />
        </g>
        {/* Left eye — dark oval */}
        <ellipse cx="18" cy="21" rx="2" ry="3" fill="white" />
        {/* Right eye — white oval */}
        <ellipse cx="30" cy="21" rx="2" ry="3" fill="#1A1A1A" />
        {/* Nose line */}
        <line x1="24" y1="18" x2="24" y2="28" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
        {/* Smile */}
        <path d="M16 30q8 6 16 0" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "photos",
    label: "Photos",
    action: "open-photos",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        {/* Rainbow flower / Photos icon */}
        <rect width="48" height="48" rx="11" fill="white" />
        {/* 8 petals in a flower arrangement */}
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#FF3B30" fillOpacity="0.85" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#FF9500" fillOpacity="0.85" transform="rotate(45 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#FFCC00" fillOpacity="0.85" transform="rotate(90 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#34C759" fillOpacity="0.85" transform="rotate(135 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#00C7BE" fillOpacity="0.85" transform="rotate(180 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#007AFF" fillOpacity="0.85" transform="rotate(225 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#5856D6" fillOpacity="0.85" transform="rotate(270 24 24)" />
        <ellipse cx="24" cy="16" rx="4" ry="7" fill="#AF52DE" fillOpacity="0.85" transform="rotate(315 24 24)" />
      </svg>
    ),
  },
  {
    id: "daw",
    label: "DAW",
    action: "open-daw",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        {/* Step sequencer grid */}
        <rect width="48" height="48" rx="11" fill="#1A1A1A" />
        {/* 4x4 grid of pads */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => {
            const active = (row === 0 && col === 0) || (row === 1 && col === 1) || (row === 2 && col === 2) || (row === 0 && col === 3) || (row === 3 && col === 1);
            return (
              <rect
                key={`${row}-${col}`}
                x={10 + col * 8}
                y={10 + row * 8}
                width="6"
                height="6"
                rx="1"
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
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        {/* VCEEZY logo — mirrored sound wave arcs */}
        <rect width="48" height="48" rx="11" fill="#FCFCFC" />
        {/* Left-facing arcs (right side) */}
        <path d="M26 17c3.5 2 6 4.5 6 7s-2.5 5-6 7" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M28 13c5.5 3 9 6.5 9 11s-3.5 8-9 11" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M30 9.5c7 3.5 11.5 8.5 11.5 14.5s-4.5 11-11.5 14.5" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* Right-facing arcs (left side) */}
        <path d="M22 17c-3.5 2-6 4.5-6 7s2.5 5 6 7" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M20 13c-5.5 3-9 6.5-9 11s3.5 8 9 11" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M18 9.5c-7 3.5-11.5 8.5-11.5 14.5s4.5 11 11.5 14.5" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
];

// --- DockIcon with true macOS magnification ---
interface DockIconProps {
  app: DockApp;
  mouseX: ReturnType<typeof useMotionValue<number>>;
  onClick: (app: DockApp) => void;
  active?: boolean;
}

function DockIcon({ app, mouseX, onClick, active }: DockIconProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [hovered, setHovered] = useState(false);
  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const distance = useTransform(mouseX, (mx: number) => {
    if (mx < 0) return 300;
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 300;
    return Math.abs(mx - (bounds.left + bounds.width / 2));
  });

  // macOS magnification: subtle scale, critically damped
  const rawScale = useTransform(distance, [0, 50, 100, 160], [1.18, 1.08, 1.01, 1.0]);
  const scale = useSpring(rawScale, { stiffness: 400, damping: 35, mass: 0.3 });
  const size = useTransform(scale, (s: number) => s * 48);

  const handleClick = () => {
    setBouncing(true);
    timeoutRef.current = setTimeout(() => {
      setBouncing(false);
      onClick(app);
    }, 350);
  };

  return (
    <div className="flex flex-col items-center relative">
      <AnimatePresence>
        {hovered && (
          <motion.div
            className="absolute -top-10 px-3 py-1.5 rounded-md text-[11px] font-medium text-white whitespace-nowrap pointer-events-none"
            style={{
              background: "rgba(30,30,30,0.8)",
              backdropFilter: "blur(16px)",
              boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
            }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {app.label}
            <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45" style={{ background: "rgba(30,30,30,0.8)" }} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        ref={ref}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative cursor-pointer flex items-center justify-center"
        style={{
          width: size,
          height: size,
        }}
        animate={{ y: bouncing ? -6 : 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        whileTap={{ scale: 0.92, transition: { type: "spring", stiffness: 400, damping: 20 } }}
      >
        <div className="w-full h-full flex items-center justify-center">
          {app.icon}
        </div>
      </motion.button>

      {/* Active indicator dot */}
      <AnimatePresence>
        {active && (
          <motion.div
            className="absolute -bottom-1.5 rounded-full"
            style={{
              width: 4,
              height: 4,
              background: "white",
              boxShadow: "0 0 6px rgba(255,255,255,0.6)",
            }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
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
  const mouseX = useMotionValue(-1);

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
      className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-2 px-3 py-2"
      style={{
        borderRadius: "18px",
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
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(-1)}
      initial={{ y: 80, opacity: 0, filter: "blur(4px)" }}
      animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30, delay: 2 }}
    >
      {DOCK_APPS.map((app) => (
        <DockIcon
          key={app.id}
          app={app}
          mouseX={mouseX}
          onClick={handleClick}
          active={activeWindows.includes(app.id)}
        />
      ))}
    </motion.div>
  );
}
