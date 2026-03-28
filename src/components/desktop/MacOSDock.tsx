"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// 4 dock apps — clean, minimal, glassmorphic
const DOCK_APPS = [
  {
    id: "finder",
    label: "Finder",
    action: "finder" as const,
    tint: "rgba(90, 200, 250, 0.35)",
    borderTint: "rgba(90, 200, 250, 0.2)",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M3 7a1.5 1.5 0 011.5-1.5h4.5L10.5 7H19a1.5 1.5 0 011.5 1.5V18A1.5 1.5 0 0119 19.5H4.5A1.5 1.5 0 013 18V7z" fill="white" fillOpacity="0.85" />
        <path d="M2 10a1.5 1.5 0 011.5-1.5h17A1.5 1.5 0 0122 10v9.5a1.5 1.5 0 01-1.5 1.5h-17A1.5 1.5 0 012 19.5V10z" fill="white" fillOpacity="0.95" />
      </svg>
    ),
  },
  {
    id: "collection",
    label: "Collection",
    action: "navigate" as const,
    href: "/collection",
    tint: "rgba(255, 120, 150, 0.3)",
    borderTint: "rgba(255, 120, 150, 0.15)",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="white" fillOpacity="0.9" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="white" fillOpacity="0.65" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="white" fillOpacity="0.65" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="white" fillOpacity="0.45" />
      </svg>
    ),
  },
  {
    id: "player",
    label: "Player",
    action: "navigate" as const,
    href: "/player",
    tint: "rgba(225, 29, 72, 0.3)",
    borderTint: "rgba(225, 29, 72, 0.15)",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="white" strokeOpacity="0.5" strokeWidth="1" fill="none" />
        <circle cx="12" cy="12" r="6" stroke="white" strokeOpacity="0.25" strokeWidth="0.5" fill="none" />
        <circle cx="12" cy="12" r="2.5" fill="white" fillOpacity="0.9" />
        <path d="M20 4l-0.8 1.2-6 7.5" stroke="white" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "merch",
    label: "Merch",
    action: "navigate" as const,
    href: "/merch",
    tint: "rgba(30, 30, 30, 0.5)",
    borderTint: "rgba(255, 255, 255, 0.08)",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="6" width="3.2" height="12" rx="0.5" fill="white" fillOpacity="0.9" />
        <rect x="7" y="6" width="3.2" height="12" rx="0.5" fill="white" fillOpacity="0.8" />
        <rect x="11" y="6" width="3.2" height="12" rx="0.5" fill="white" fillOpacity="0.9" />
        <rect x="15" y="6" width="3.2" height="12" rx="0.5" fill="white" fillOpacity="0.8" />
        <rect x="19" y="6" width="2.5" height="12" rx="0.5" fill="white" fillOpacity="0.9" />
        <rect x="5.5" y="6" width="2.2" height="7.5" rx="0.3" fill="rgba(0,0,0,0.7)" />
        <rect x="9.5" y="6" width="2.2" height="7.5" rx="0.3" fill="rgba(0,0,0,0.7)" />
        <rect x="16.5" y="6" width="2.2" height="7.5" rx="0.3" fill="rgba(0,0,0,0.7)" />
      </svg>
    ),
  },
] as const;

interface DockIconProps {
  app: (typeof DOCK_APPS)[number];
  mouseX: ReturnType<typeof useMotionValue<number>>;
  onClick: (app: (typeof DOCK_APPS)[number]) => void;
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

  // Heavier physics — high damping, low stiffness = smooth and weighted
  const rawScale = useTransform(distance, [0, 70, 150], [1.35, 1.12, 1.0]);
  const scale = useSpring(rawScale, { stiffness: 170, damping: 26, mass: 1.2 });
  const size = useTransform(scale, (s: number) => s * 50);

  const handleClick = () => {
    setBouncing(true);
    setTimeout(() => {
      setBouncing(false);
      onClick(app);
    }, 350);
  };

  return (
    <div className="flex flex-col items-center relative">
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
          transition={{ duration: 0.15, ease: "easeOut" }}
        >
          {app.label}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45" style={{ background: "rgba(30,30,30,0.8)" }} />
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
          background: app.tint,
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: `1px solid ${app.borderTint}`,
          boxShadow: `
            0 1px 2px rgba(0,0,0,0.04),
            0 3px 8px rgba(0,0,0,0.06),
            inset 0 1px 0 rgba(255,255,255,0.2),
            inset 0 -1px 0 rgba(0,0,0,0.05)
          `,
        }}
        animate={bouncing ? {
          y: [0, -12, 0, -5, 0],
          transition: { duration: 0.4, ease: "easeInOut", times: [0, 0.25, 0.5, 0.75, 1] },
        } : {}}
        whileTap={{ scale: 0.92, transition: { duration: 0.1 } }}
      >
        {/* Glass highlight */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: "22%",
            background: "linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 50%)",
          }}
        />
        <div className="w-full h-full flex items-center justify-center relative z-10">
          {app.icon}
        </div>
      </motion.button>
    </div>
  );
}

interface MacOSDockProps {
  onOpenFinder: () => void;
  onNavigate?: (href: string) => void;
}

export default function MacOSDock({ onOpenFinder, onNavigate }: MacOSDockProps) {
  const mouseX = useMotionValue(-1);

  const handleClick = (app: (typeof DOCK_APPS)[number]) => {
    if (app.action === "finder") {
      onOpenFinder();
    } else if (app.action === "navigate" && "href" in app) {
      if (onNavigate) {
        onNavigate(app.href);
      } else {
        window.location.href = app.href;
      }
    }
  };

  return (
    <motion.div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-2 px-3 py-2"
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
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 120, damping: 20, mass: 1.5, delay: 0.3 }}
    >
      {DOCK_APPS.map((app, i) => (
        <span key={app.id} className="flex items-end">
          <DockIcon app={app} mouseX={mouseX} onClick={handleClick} />
          {i === 0 && (
            <div className="w-px h-8 mx-1.5 bg-white/10 self-center" />
          )}
        </span>
      ))}
    </motion.div>
  );
}
