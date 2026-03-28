"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// Slim dock — just key apps like a real Mac desktop
const DOCK_APPS = [
  {
    id: "finder",
    label: "Finder",
    action: "finder" as const,
    // Finder icon — two-tone face
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="url(#finder-bg)" />
        <defs>
          <linearGradient id="finder-bg" x1="0" y1="0" x2="0" y2="30">
            <stop offset="0%" stopColor="#42A5F5" />
            <stop offset="100%" stopColor="#1565C0" />
          </linearGradient>
        </defs>
        {/* Face */}
        <rect x="6" y="4" width="18" height="22" rx="3" fill="white" fillOpacity="0.95" />
        {/* Left half dark */}
        <path d="M6 7a3 3 0 013-3h6v22H9a3 3 0 01-3-3V7z" fill="#1A1A1A" fillOpacity="0.85" />
        {/* Eyes */}
        <circle cx="11" cy="13" r="1.2" fill="white" />
        <circle cx="19" cy="13" r="1.2" fill="#1A1A1A" />
        {/* Smile */}
        <path d="M11 19c1 2 7 2 8 0" stroke="#1A1A1A" strokeWidth="1" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    id: "collection",
    label: "Collection",
    action: "navigate" as const,
    href: "/collection",
    // Gallery icon
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="url(#gallery-bg)" />
        <defs>
          <linearGradient id="gallery-bg" x1="0" y1="0" x2="30" y2="30">
            <stop offset="0%" stopColor="#FF9A76" />
            <stop offset="50%" stopColor="#FF6B9D" />
            <stop offset="100%" stopColor="#C44DFF" />
          </linearGradient>
        </defs>
        {/* Flower/sunflower shape */}
        <circle cx="15" cy="15" r="4" fill="white" fillOpacity="0.9" />
        {/* Petals */}
        <circle cx="15" cy="8" r="2.5" fill="white" fillOpacity="0.5" />
        <circle cx="20.5" cy="11" r="2.5" fill="white" fillOpacity="0.45" />
        <circle cx="20.5" cy="19" r="2.5" fill="white" fillOpacity="0.4" />
        <circle cx="15" cy="22" r="2.5" fill="white" fillOpacity="0.35" />
        <circle cx="9.5" cy="19" r="2.5" fill="white" fillOpacity="0.4" />
        <circle cx="9.5" cy="11" r="2.5" fill="white" fillOpacity="0.45" />
      </svg>
    ),
  },
  {
    id: "player",
    label: "Player",
    action: "navigate" as const,
    href: "/player",
    // Music app icon — note on gradient
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="url(#music-bg)" />
        <defs>
          <linearGradient id="music-bg" x1="0" y1="0" x2="0" y2="30">
            <stop offset="0%" stopColor="#FC5C7D" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        {/* Music note */}
        <path d="M19 8v11" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="20" r="3.5" fill="white" fillOpacity="0.9" />
        <path d="M19 8l1-2h3v4l-4 1" fill="white" fillOpacity="0.7" />
      </svg>
    ),
  },
  {
    id: "merch",
    label: "Merch",
    action: "navigate" as const,
    href: "/merch",
    // Piano keys icon
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="#1A1A1A" />
        {/* White keys */}
        <rect x="4" y="7" width="4" height="16" rx="0.5" fill="white" fillOpacity="0.9" />
        <rect x="9" y="7" width="4" height="16" rx="0.5" fill="white" fillOpacity="0.85" />
        <rect x="14" y="7" width="4" height="16" rx="0.5" fill="white" fillOpacity="0.9" />
        <rect x="19" y="7" width="4" height="16" rx="0.5" fill="white" fillOpacity="0.85" />
        <rect x="24" y="7" width="3" height="16" rx="0.5" fill="white" fillOpacity="0.9" />
        {/* Black keys */}
        <rect x="7" y="7" width="3" height="10" rx="0.5" fill="#1A1A1A" />
        <rect x="12" y="7" width="3" height="10" rx="0.5" fill="#1A1A1A" />
        <rect x="20" y="7" width="3" height="10" rx="0.5" fill="#1A1A1A" />
      </svg>
    ),
  },
  {
    id: "discord",
    label: "Discord",
    action: "external" as const,
    href: "https://discord.gg/mTTGvTYKaQ",
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="#5865F2" />
        <path d="M21.3 11.4a12.4 12.4 0 00-3.1-1 .05.05 0 00-.05.02c-.14.24-.28.55-.38.8a11.4 11.4 0 00-3.46 0 8 8 0 00-.4-.8.04.04 0 00-.04-.02c-1.07.19-2.1.51-3.08.97a.04.04 0 00-.02.02c-1.96 2.93-2.5 5.8-2.24 8.62a.05.05 0 00.02.04 12.5 12.5 0 003.77 1.9.05.05 0 00.05-.01c.29-.4.55-.82.77-1.26a.05.05 0 00-.02-.07 8.2 8.2 0 01-1.18-.56.05.05 0 010-.08c.08-.06.16-.12.24-.19a.04.04 0 01.05 0 8.9 8.9 0 007.57 0 .04.04 0 01.05 0c.08.07.16.13.24.19a.05.05 0 01 0 .08c-.38.22-.77.4-1.18.56a.05.05 0 00-.03.07c.23.44.49.86.77 1.26a.04.04 0 00.05.01 12.4 12.4 0 003.78-1.9.05.05 0 00.02-.04c.3-3.1-.5-5.8-2.12-8.18a.04.04 0 00-.02-.02zM13 19.2c-.71 0-1.3-.65-1.3-1.45s.58-1.45 1.3-1.45c.72 0 1.3.66 1.29 1.45 0 .8-.57 1.45-1.29 1.45zm4.77 0c-.71 0-1.3-.65-1.3-1.45s.58-1.45 1.3-1.45c.72 0 1.3.66 1.29 1.45 0 .8-.57 1.45-1.29 1.45z" fill="white" />
      </svg>
    ),
  },
  {
    id: "x",
    label: "X",
    action: "external" as const,
    href: "https://x.com/VceezyNFT",
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect width="30" height="30" rx="7" fill="#000" />
        <path d="M19.5 9h2l-4.4 5L22 21h-3.9l-3-4-3.5 4H9.5l4.7-5.4L9.3 9h4l2.7 3.6L19.5 9zm-.7 10.8h1.1L12 10.2h-1.2l8 9.6z" fill="white" />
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

  const rawScale = useTransform(distance, [0, 60, 140], [1.4, 1.15, 1.0]);
  const scale = useSpring(rawScale, { stiffness: 300, damping: 20 });
  const size = useTransform(scale, (s: number) => s * 48);

  const handleClick = () => {
    setBouncing(true);
    setTimeout(() => {
      setBouncing(false);
      onClick(app);
    }, 400);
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
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45" style={{ background: "rgba(30,30,30,0.85)" }} />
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
        }}
        animate={bouncing ? {
          y: [0, -16, 0, -8, 0, -3, 0],
          transition: { duration: 0.5, times: [0, 0.2, 0.4, 0.55, 0.7, 0.85, 1] },
        } : {}}
        whileTap={{ scale: 0.9 }}
      >
        <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full">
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
    } else if (app.action === "external" && "href" in app) {
      window.open(app.href, "_blank", "noopener,noreferrer");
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
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-[6px] px-2.5 py-1.5"
      style={{
        borderRadius: "16px",
        background: "rgba(255,255,255,0.2)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        border: "1px solid rgba(255,255,255,0.3)",
        boxShadow: "0 0 0 0.5px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.4)",
      }}
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(-1)}
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 25, delay: 0.3 }}
    >
      {DOCK_APPS.map((app, i) => (
        <span key={app.id} className="flex items-end">
          <DockIcon app={app} mouseX={mouseX} onClick={handleClick} />
          {/* Divider after Finder */}
          {i === 0 && (
            <div className="w-px h-8 mx-1 bg-white/10 self-center" />
          )}
        </span>
      ))}
    </motion.div>
  );
}
