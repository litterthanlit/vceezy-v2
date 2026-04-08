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
  const size = useTransform(scale, (s: number) => s * 64);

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
