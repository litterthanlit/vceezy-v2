"use client";

import { motion, AnimatePresence } from "framer-motion";
import VceezyDAW from "@/components/daw/VceezyDAW";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onFocus?: () => void;
  zIndex?: number;
}

export default function DesktopDAW({ isOpen, onClose, onFocus, zIndex = 9994 }: Props) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed select-none"
          style={{ top: 60, left: "50%", x: "-50%", zIndex }}
          onPointerDownCapture={onFocus}
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          drag
          dragMomentum={false}
        >
          {/* Header bar — matches DesktopInstrument style */}
          <div
            className="flex items-center justify-between px-3 py-2 rounded-t-lg cursor-grab active:cursor-grabbing"
            style={{
              background: "linear-gradient(180deg, #3a3a3e 0%, #2e2e32 100%)",
              borderBottom: "1px solid rgba(0,0,0,0.3)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all"
                style={{ boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.2)" }}
              />
              <div className="w-3 h-3 rounded-full bg-[#FEBC2E] opacity-40" />
              <div className="w-3 h-3 rounded-full bg-[#28C840] opacity-40" />
            </div>
            <div className="text-[10px] text-[#888] font-medium tracking-wider uppercase">
              VCEEZY DAW v1.0
            </div>
            <div className="w-16" />
          </div>

          <VceezyDAW variant="desktop" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
