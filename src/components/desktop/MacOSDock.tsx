"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// macOS-style app icon definitions with rich gradients
const DOCK_APPS = [
  {
    id: "collection",
    label: "Collection",
    gradient: "linear-gradient(145deg, #60A5FA, #2563EB, #1D4ED8)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <rect x="3" y="3" width="8" height="8" rx="2" fill="white" fillOpacity="0.95" />
        <rect x="15" y="3" width="8" height="8" rx="2" fill="white" fillOpacity="0.7" />
        <rect x="3" y="15" width="8" height="8" rx="2" fill="white" fillOpacity="0.7" />
        <rect x="15" y="15" width="8" height="8" rx="2" fill="white" fillOpacity="0.5" />
      </svg>
    ),
  },
  {
    id: "player",
    label: "Player",
    gradient: "linear-gradient(145deg, #FB7185, #E11D48, #BE123C)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <path d="M18 13L10 8v10l8-5z" fill="white" fillOpacity="0.95" />
        <circle cx="13" cy="13" r="9" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" fill="none" />
      </svg>
    ),
  },
  {
    id: "history",
    label: "History",
    gradient: "linear-gradient(145deg, #FBBF24, #D97706, #B45309)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="13" r="9" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" fill="none" />
        <path d="M13 7v6.5l4 2.5" stroke="white" strokeOpacity="0.95" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "lost-tapes",
    label: "Lost Tapes",
    gradient: "linear-gradient(145deg, #A78BFA, #7C3AED, #5B21B6)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <rect x="4" y="6" width="18" height="14" rx="2" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" fill="none" />
        <circle cx="10" cy="13" r="2.5" stroke="white" strokeOpacity="0.8" strokeWidth="1.2" fill="none" />
        <circle cx="16" cy="13" r="2.5" stroke="white" strokeOpacity="0.8" strokeWidth="1.2" fill="none" />
        <path d="M12.5 13h1" stroke="white" strokeOpacity="0.5" strokeWidth="1" />
      </svg>
    ),
  },
  {
    id: "liftoff",
    label: "The Liftoff",
    gradient: "linear-gradient(145deg, #F87171, #DC2626, #991B1B)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <path d="M13 4c0 0-6 4-6 12l3 4h6l3-4c0-8-6-12-6-12z" fill="white" fillOpacity="0.9" />
        <circle cx="13" cy="12" r="2" fill="#DC2626" />
        <path d="M10 20l-2 3M16 20l2 3M13 20v3" stroke="white" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "about",
    label: "Vcente!",
    gradient: "linear-gradient(145deg, #34D399, #059669, #047857)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="10" r="4" fill="white" fillOpacity="0.9" />
        <path d="M7 21c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="white" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M18 6l1.5-1.5M19.5 8.5L21 7" stroke="white" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "team",
    label: "Team",
    gradient: "linear-gradient(145deg, #22D3EE, #0891B2, #0E7490)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="9" cy="10" r="3" fill="white" fillOpacity="0.9" />
        <circle cx="17" cy="10" r="3" fill="white" fillOpacity="0.7" />
        <path d="M4 21c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="white" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 21c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="white" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "collaborators",
    label: "Collaborators",
    gradient: "linear-gradient(145deg, #818CF8, #4F46E5, #3730A3)",
    icon: (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="8" cy="13" r="3.5" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" fill="none" />
        <circle cx="18" cy="13" r="3.5" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" fill="none" />
        <path d="M11.5 13h3" stroke="white" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;

interface DockIconProps {
  app: (typeof DOCK_APPS)[number];
  mouseX: ReturnType<typeof useMotionValue<number>>;
  onClick: (id: string) => void;
}

function DockIcon({ app, mouseX, onClick }: DockIconProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [bouncing, setBouncing] = useState(false);

  const distance = useTransform(mouseX, (mx: number) => {
    if (mx < 0) return 200;
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 200;
    return Math.abs(mx - (bounds.left + bounds.width / 2));
  });

  const rawScale = useTransform(distance, [0, 60, 140], [1.5, 1.2, 1.0]);
  const scale = useSpring(rawScale, { stiffness: 300, damping: 20 });
  const size = useTransform(scale, (s: number) => s * 52);

  const handleClick = () => {
    setBouncing(true);
    setTimeout(() => {
      setBouncing(false);
      onClick(app.id);
    }, 500);
  };

  return (
    <div className="flex flex-col items-center relative">
      {/* Tooltip */}
      {hovered && (
        <motion.div
          className="absolute -top-10 px-3 py-1.5 rounded-md text-[11px] font-medium text-white whitespace-nowrap pointer-events-none"
          style={{
            background: "rgba(30,30,30,0.85)",
            backdropFilter: "blur(12px)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          {app.label}
          {/* Tooltip arrow */}
          <div
            className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45"
            style={{ background: "rgba(30,30,30,0.85)" }}
          />
        </motion.div>
      )}

      <motion.button
        ref={ref}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative cursor-pointer"
        style={{
          width: size,
          height: size,
          borderRadius: "22%",
          background: app.gradient,
          boxShadow: `
            0 1px 1px rgba(0,0,0,0.06),
            0 2px 4px rgba(0,0,0,0.08),
            0 4px 8px rgba(0,0,0,0.06),
            inset 0 1px 0 rgba(255,255,255,0.25),
            inset 0 -1px 0 rgba(0,0,0,0.1)
          `,
        }}
        animate={bouncing ? {
          y: [0, -20, 0, -10, 0, -4, 0],
          transition: { duration: 0.6, times: [0, 0.2, 0.4, 0.55, 0.7, 0.85, 1] },
        } : {}}
        whileTap={{ scale: 0.9 }}
      >
        {/* Glossy highlight */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: "22%",
            background: "linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.05) 100%)",
          }}
        />
        {/* Icon */}
        <div className="w-full h-full flex items-center justify-center relative z-10">
          {app.icon}
        </div>
      </motion.button>
    </div>
  );
}

interface MacOSDockProps {
  onOpenApp: (id: string) => void;
}

export default function MacOSDock({ onOpenApp }: MacOSDockProps) {
  const mouseX = useMotionValue(-1);

  return (
    <motion.div
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-[6px] px-2.5 py-1.5"
      style={{
        borderRadius: "18px",
        background: "rgba(255,255,255,0.25)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        border: "1px solid rgba(255,255,255,0.4)",
        boxShadow: `
          0 0 0 0.5px rgba(0,0,0,0.06),
          0 4px 16px rgba(0,0,0,0.08),
          0 8px 32px rgba(0,0,0,0.04),
          inset 0 1px 0 rgba(255,255,255,0.5)
        `,
      }}
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(-1)}
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 25, delay: 0.3 }}
    >
      {DOCK_APPS.map((app) => (
        <DockIcon key={app.id} app={app} mouseX={mouseX} onClick={onOpenApp} />
      ))}
    </motion.div>
  );
}
