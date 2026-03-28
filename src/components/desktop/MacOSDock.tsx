"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// macOS-style app icons — detailed, layered SVGs with character
const DOCK_APPS = [
  {
    id: "collection",
    label: "Collection",
    gradient: "linear-gradient(145deg, #5B9CFF, #2463EB, #1746A8)",
    // Gallery wall — three framed artworks, like a museum
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Back frame */}
        <rect x="16" y="4" width="10" height="12" rx="1.5" fill="white" fillOpacity="0.4" />
        <rect x="17.5" y="5.5" width="7" height="9" rx="0.5" fill="white" fillOpacity="0.15" />
        {/* Middle frame */}
        <rect x="3" y="6" width="11" height="14" rx="1.5" fill="white" fillOpacity="0.6" />
        <rect x="4.5" y="7.5" width="8" height="11" rx="0.5" fill="white" fillOpacity="0.2" />
        {/* Landscape inside */}
        <path d="M4.5 15l3-3 2 1.5 3-4v8h-8z" fill="white" fillOpacity="0.35" />
        {/* Front frame */}
        <rect x="11" y="14" width="14" height="12" rx="1.5" fill="white" fillOpacity="0.9" />
        <rect x="12.5" y="15.5" width="11" height="9" rx="0.5" fill="white" fillOpacity="0.25" />
        {/* Mountain scene inside */}
        <path d="M12.5 22l4-4.5 3 2 4-5v7.5h-11z" fill="white" fillOpacity="0.5" />
        <circle cx="21" cy="17" r="1.2" fill="white" fillOpacity="0.6" />
      </svg>
    ),
  },
  {
    id: "player",
    label: "Player",
    gradient: "linear-gradient(145deg, #FF6B8A, #E11D48, #9F1239)",
    // Vinyl record with tonearm
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Record */}
        <circle cx="14" cy="16" r="10" fill="white" fillOpacity="0.15" />
        <circle cx="14" cy="16" r="8" fill="white" fillOpacity="0.1" />
        <circle cx="14" cy="16" r="6" stroke="white" strokeOpacity="0.25" strokeWidth="0.5" fill="none" />
        <circle cx="14" cy="16" r="4" stroke="white" strokeOpacity="0.2" strokeWidth="0.5" fill="none" />
        <circle cx="14" cy="16" r="2.5" fill="white" fillOpacity="0.9" />
        <circle cx="14" cy="16" r="0.8" fill="#E11D48" />
        {/* Grooves */}
        <circle cx="14" cy="16" r="7" stroke="white" strokeOpacity="0.12" strokeWidth="0.4" fill="none" />
        <circle cx="14" cy="16" r="9" stroke="white" strokeOpacity="0.08" strokeWidth="0.4" fill="none" />
        {/* Tonearm */}
        <path d="M24 4l-1 1.5-7.5 8" stroke="white" strokeOpacity="0.85" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="24" cy="4" r="1.5" fill="white" fillOpacity="0.7" />
        <circle cx="15.5" cy="13.5" r="0.8" fill="white" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    id: "history",
    label: "History",
    gradient: "linear-gradient(145deg, #FFD060, #D97706, #92400E)",
    // Open book with timeline
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Book spine */}
        <path d="M15 6v19" stroke="white" strokeOpacity="0.5" strokeWidth="0.8" />
        {/* Left page */}
        <path d="M4 7c3-1 7-1 11 0v18c-4-1-8-1-11 0V7z" fill="white" fillOpacity="0.85" />
        {/* Right page */}
        <path d="M15 7c4-1 8-1 11 0v18c-3-1-7-1-11 0V7z" fill="white" fillOpacity="0.65" />
        {/* Text lines left */}
        <path d="M7 11h5M7 13.5h4M7 16h5M7 18.5h3" stroke="#D97706" strokeOpacity="0.4" strokeWidth="0.7" strokeLinecap="round" />
        {/* Text lines right */}
        <path d="M18 11h5M18 13.5h4M18 16h5M18 18.5h3" stroke="#D97706" strokeOpacity="0.3" strokeWidth="0.7" strokeLinecap="round" />
        {/* Timeline dot */}
        <circle cx="7" cy="11" r="0.8" fill="#D97706" fillOpacity="0.6" />
        <circle cx="7" cy="16" r="0.8" fill="#D97706" fillOpacity="0.6" />
      </svg>
    ),
  },
  {
    id: "lost-tapes",
    label: "Lost Tapes",
    gradient: "linear-gradient(145deg, #C084FC, #7C3AED, #4C1D95)",
    // Cassette tape — detailed
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Tape body */}
        <rect x="3" y="7" width="24" height="16" rx="2.5" fill="white" fillOpacity="0.9" />
        {/* Label area */}
        <rect x="5" y="9" width="20" height="8" rx="1" fill="#7C3AED" fillOpacity="0.3" />
        {/* Label text lines */}
        <path d="M8 11.5h14M8 13.5h10" stroke="white" strokeOpacity="0.5" strokeWidth="0.6" strokeLinecap="round" />
        {/* Reels */}
        <circle cx="10.5" cy="18" r="2.5" fill="white" fillOpacity="0.3" stroke="white" strokeOpacity="0.5" strokeWidth="0.8" />
        <circle cx="19.5" cy="18" r="2.5" fill="white" fillOpacity="0.3" stroke="white" strokeOpacity="0.5" strokeWidth="0.8" />
        {/* Reel centers */}
        <circle cx="10.5" cy="18" r="0.8" fill="#7C3AED" fillOpacity="0.6" />
        <circle cx="19.5" cy="18" r="0.8" fill="#7C3AED" fillOpacity="0.6" />
        {/* Tape between reels */}
        <path d="M13 18h4" stroke="white" strokeOpacity="0.3" strokeWidth="0.5" />
        {/* Screw holes */}
        <circle cx="5.5" cy="21" r="0.5" fill="white" fillOpacity="0.2" />
        <circle cx="24.5" cy="21" r="0.5" fill="white" fillOpacity="0.2" />
        {/* Reel spokes */}
        <path d="M10.5 16v4M9 18h3" stroke="white" strokeOpacity="0.2" strokeWidth="0.4" />
        <path d="M19.5 16v4M18 18h3" stroke="white" strokeOpacity="0.2" strokeWidth="0.4" />
      </svg>
    ),
  },
  {
    id: "liftoff",
    label: "The Liftoff",
    gradient: "linear-gradient(145deg, #FF8A65, #E64A19, #BF360C)",
    // Concert ticket with tear perforation
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Ticket body */}
        <rect x="3" y="7" width="24" height="16" rx="2" fill="white" fillOpacity="0.9" />
        {/* Tear perforation */}
        <path d="M21 7v1.5M21 10.5v1.5M21 14v1.5M21 17.5v1.5M21 21v2" stroke="#E64A19" strokeOpacity="0.3" strokeWidth="0.5" strokeLinecap="round" strokeDasharray="1.5 1.5" />
        {/* Star burst — event symbol */}
        <path d="M11 15l-2-1.5 1-2.3h2.5L11 9l1.5 2.2H15l-2 2.3 1 2.5-2.5-1.5L9 16l1-2.5" fill="#E64A19" fillOpacity="0.4" />
        {/* Text on stub */}
        <path d="M23 11h2M23 13h1.5M23 15h2" stroke="#E64A19" strokeOpacity="0.25" strokeWidth="0.6" strokeLinecap="round" />
        {/* ADMIT ONE text */}
        <path d="M6 19h8" stroke="#E64A19" strokeOpacity="0.2" strokeWidth="0.5" strokeLinecap="round" />
        <path d="M6 21h5" stroke="#E64A19" strokeOpacity="0.15" strokeWidth="0.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "about",
    label: "Vcente!",
    gradient: "linear-gradient(145deg, #4ADE80, #16A34A, #14532D)",
    // Music producer — headphones with mic
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Head silhouette */}
        <circle cx="15" cy="13" r="5.5" fill="white" fillOpacity="0.85" />
        {/* Headphone band */}
        <path d="M7 15c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="white" strokeOpacity="0.9" strokeWidth="1.8" strokeLinecap="round" />
        {/* Left earpiece */}
        <rect x="5" y="13" width="4" height="6" rx="2" fill="white" fillOpacity="0.95" />
        {/* Right earpiece */}
        <rect x="21" y="13" width="4" height="6" rx="2" fill="white" fillOpacity="0.95" />
        {/* Mic arm */}
        <path d="M9 19c0 2 1.5 4 4 5" stroke="white" strokeOpacity="0.6" strokeWidth="0.8" strokeLinecap="round" />
        {/* Mic */}
        <circle cx="13.5" cy="24.5" r="1.2" fill="white" fillOpacity="0.7" />
        {/* Star sparkle */}
        <path d="M22 6l0.5 1.5L24 8l-1.5 0.5L22 10l-0.5-1.5L20 8l1.5-0.5z" fill="white" fillOpacity="0.8" />
      </svg>
    ),
  },
  {
    id: "team",
    label: "Team",
    gradient: "linear-gradient(145deg, #38BDF8, #0284C7, #075985)",
    // ID badge with lanyard
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Lanyard */}
        <path d="M15 2v5" stroke="white" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 2h6" stroke="white" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
        {/* Badge */}
        <rect x="6" y="7" width="18" height="20" rx="2.5" fill="white" fillOpacity="0.9" />
        {/* Photo area */}
        <rect x="9" y="10" width="12" height="8" rx="1" fill="#0284C7" fillOpacity="0.15" />
        {/* Person silhouette in photo */}
        <circle cx="15" cy="13" r="2.5" fill="#0284C7" fillOpacity="0.25" />
        <path d="M11 18c0-2.2 1.8-4 4-4s4 1.8 4 4" fill="#0284C7" fillOpacity="0.15" />
        {/* Name line */}
        <rect x="9" y="20" width="12" height="1.2" rx="0.6" fill="#0284C7" fillOpacity="0.25" />
        {/* Role line */}
        <rect x="11" y="23" width="8" height="1" rx="0.5" fill="#0284C7" fillOpacity="0.15" />
        {/* Clip */}
        <rect x="13" y="5.5" width="4" height="3" rx="0.5" fill="white" fillOpacity="0.7" />
      </svg>
    ),
  },
  {
    id: "collaborators",
    label: "Collaborators",
    gradient: "linear-gradient(145deg, #A5B4FC, #4F46E5, #312E81)",
    // Handshake
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        {/* Left hand */}
        <path d="M4 14l4-3 4 2 3-1" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Right hand */}
        <path d="M26 14l-4-3-4 2-3-1" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Handshake center */}
        <path d="M11 16l2 1.5 2-1 2 1.5 2-1" stroke="white" strokeOpacity="0.85" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Lower arm lines */}
        <path d="M4 14l2 5h3" stroke="white" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M26 14l-2 5h-3" stroke="white" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        {/* Connection sparks */}
        <circle cx="15" cy="9" r="0.8" fill="white" fillOpacity="0.6" />
        <path d="M13 7.5l0.3 1M17 7.5l-0.3 1M15 6v1" stroke="white" strokeOpacity="0.4" strokeWidth="0.5" strokeLinecap="round" />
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
          opacity: 0.8,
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
