"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  LayoutGrid,
  Music,
  Clock,
  Disc3,
  Rocket,
  Star,
  Users,
  Link2,
} from "lucide-react";

const DOCK_APPS = [
  { id: "collection", label: "Collection", Icon: LayoutGrid, color: "#3B82F6" },
  { id: "player", label: "Player", Icon: Music, color: "#EC4899" },
  { id: "history", label: "History", Icon: Clock, color: "#F59E0B" },
  { id: "lost-tapes", label: "Lost Tapes", Icon: Disc3, color: "#8B5CF6" },
  { id: "liftoff", label: "The Liftoff", Icon: Rocket, color: "#EF4444" },
  { id: "about", label: "Vcente!", Icon: Star, color: "#10B981" },
  { id: "team", label: "Team", Icon: Users, color: "#06B6D4" },
  { id: "collaborators", label: "Collaborators", Icon: Link2, color: "#6366F1" },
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

  // Distance from mouse to this icon's center
  const distance = useTransform(mouseX, (mx: number) => {
    if (mx < 0) return 200; // mouse not on dock
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 200;
    return Math.abs(mx - (bounds.left + bounds.width / 2));
  });

  // Scale based on distance: close = big, far = normal
  const rawScale = useTransform(distance, [0, 60, 140], [1.5, 1.2, 1.0]);
  const scale = useSpring(rawScale, { stiffness: 300, damping: 20 });

  // Icon size derived from scale
  const size = useTransform(scale, (s: number) => s * 48);

  const handleClick = () => {
    setBouncing(true);
    setTimeout(() => {
      setBouncing(false);
      onClick(app.id);
    }, 500);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Tooltip */}
      {hovered && (
        <motion.div
          className="absolute -top-10 px-2.5 py-1 rounded-md text-xs text-white whitespace-nowrap pointer-events-none"
          style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          {app.label}
        </motion.div>
      )}

      <motion.button
        ref={ref}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative rounded-xl overflow-hidden cursor-pointer"
        style={{
          width: size,
          height: size,
          background: `linear-gradient(135deg, ${app.color}22, ${app.color}11)`,
          border: "1px solid rgba(0,0,0,0.04)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
        animate={bouncing ? {
          y: [0, -20, 0, -10, 0, -4, 0],
          transition: { duration: 0.6, times: [0, 0.2, 0.4, 0.55, 0.7, 0.85, 1] },
        } : {}}
        whileTap={{ scale: 0.9 }}
      >
        <div className="w-full h-full flex items-center justify-center">
          <app.Icon size={22} color={app.color} strokeWidth={1.5} />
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
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9997] flex items-end gap-1 px-3 py-2 rounded-2xl border border-black/[0.04]"
      style={{
        background: "rgba(255,255,255,0.7)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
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
