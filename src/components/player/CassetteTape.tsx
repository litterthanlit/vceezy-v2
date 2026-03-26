"use client";

// ============================================================
// VCEEZY V2 — CassetteTape
// Animated SVG cassette tape shown in NowPlaying when user
// owns a Lost Tape NFT and is playing a Lost Tapes track.
//
// Usage:
//   <CassetteTape stem="drums" isPlaying={isPlaying} size={200} />
// ============================================================

import { motion, useReducedMotion } from "framer-motion";

// ── Stem color map ──────────────────────────────────────────

const STEM_COLORS: Record<string, { tint: string; label: string }> = {
  drums:        { tint: "#85FF89", label: "DRUMS" },
  vocals:       { tint: "#F5D547", label: "VOCALS" },
  guitars:      { tint: "#FF6B9D", label: "GUITARS" },
  bass:         { tint: "#FF4D4D", label: "BASS" },
  "full-stack": { tint: "#2A2A2E", label: "FULL STACK" },
  "full stack": { tint: "#2A2A2E", label: "FULL STACK" },
};

function getStemConfig(stem: string) {
  const key = stem.toLowerCase().trim();
  return STEM_COLORS[key] ?? { tint: "#2A2A2E", label: stem.toUpperCase() };
}

// ── Props ───────────────────────────────────────────────────

interface CassetteTapeProps {
  /** Stem type — determines cassette body tint and label text */
  stem: string;
  /** Controls reel spin animation */
  isPlaying: boolean;
  /** Overall render size in px (both width and height). Default 200. */
  size?: number;
}

// ── Component ───────────────────────────────────────────────

export default function CassetteTape({ stem, isPlaying, size = 200 }: CassetteTapeProps) {
  const reduced = useReducedMotion();
  const { tint, label } = getStemConfig(stem);

  // Body tint is subtle — overlay at low opacity so the dark body shows through
  const isFull = tint === "#2A2A2E";

  return (
    <>
      {/* CSS keyframes for reel rotation — GPU-accelerated via transform */}
      <style>{`
        @keyframes vcz-reel-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        .vcz-reel-left {
          transform-origin: 68px 108px;
          animation: vcz-reel-spin 1.8s linear infinite;
          animation-play-state: ${isPlaying && !reduced ? "running" : "paused"};
        }
        .vcz-reel-right {
          transform-origin: 132px 108px;
          animation: vcz-reel-spin 1.3s linear infinite;
          animation-play-state: ${isPlaying && !reduced ? "running" : "paused"};
        }
      `}</style>

      {/* fadeUp entry animation per CLAUDE.md */}
      <motion.div
        initial={reduced ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 20, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ type: "spring", stiffness: 100, damping: 30 }}
        style={{ width: size, height: size }}
        aria-label={`Cassette tape — ${label} stem`}
        role="img"
      >
        {/*
          SVG viewport: 200 × 200
          The cassette design is drawn in a 200×200 space and scaled via
          the parent div's size prop. This keeps all the math clean.
        */}
        <svg
          viewBox="0 0 200 200"
          width={size}
          height={size}
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: "block" }}
        >
          {/* ── Outer body ────────────────────────────────────── */}
          {/* Main cassette body — dark translucent */}
          <rect
            x="10"
            y="30"
            width="180"
            height="140"
            rx="12"
            ry="12"
            fill="#1A1A1E"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />

          {/* Stem color tint overlay on the body */}
          {!isFull && (
            <rect
              x="10"
              y="30"
              width="180"
              height="140"
              rx="12"
              ry="12"
              fill={tint}
              fillOpacity="0.07"
            />
          )}

          {/* Top edge highlight */}
          <rect
            x="10"
            y="30"
            width="180"
            height="2"
            rx="1"
            fill="rgba(255,255,255,0.06)"
          />

          {/* ── Label area ────────────────────────────────────── */}
          <rect
            x="30"
            y="38"
            width="140"
            height="38"
            rx="6"
            ry="6"
            fill={isFull ? "#2A2A2E" : tint}
            fillOpacity={isFull ? 1 : 0.92}
          />

          {/* Label border */}
          <rect
            x="30"
            y="38"
            width="140"
            height="38"
            rx="6"
            ry="6"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="0.75"
          />

          {/* VCEEZY wordmark on label */}
          <text
            x="100"
            y="52"
            textAnchor="middle"
            fill={isFull ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.45)"}
            fontSize="6"
            fontFamily="Geist Sans, ui-sans-serif, system-ui, sans-serif"
            letterSpacing="3"
            fontWeight="500"
          >
            VCEEZY
          </text>

          {/* Stem label */}
          <text
            x="100"
            y="66"
            textAnchor="middle"
            fill={isFull ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.78)"}
            fontSize="9"
            fontFamily="Geist Sans, ui-sans-serif, system-ui, sans-serif"
            letterSpacing="2.5"
            fontWeight="500"
          >
            {label}
          </text>

          {/* ── Tape window ───────────────────────────────────── */}
          {/* Window cutout background */}
          <rect
            x="30"
            y="84"
            width="140"
            height="62"
            rx="8"
            ry="8"
            fill="#0D0D10"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />

          {/* Subtle tint wash inside window */}
          <rect
            x="30"
            y="84"
            width="140"
            height="62"
            rx="8"
            ry="8"
            fill={tint}
            fillOpacity="0.04"
          />

          {/* ── Left reel ─────────────────────────────────────── */}
          {/* Reel group: transform-origin set in CSS */}
          <g className="vcz-reel-left">
            {/* Outer ring */}
            <circle cx="68" cy="108" r="24" fill="#2C2C32" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            {/* Hub ring */}
            <circle cx="68" cy="108" r="16" fill="#1A1A1E" stroke="rgba(255,255,255,0.06)" strokeWidth="0.75" />
            {/* Spoke 1 */}
            <line x1="68" y1="92" x2="68" y2="100" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Spoke 2 */}
            <line x1="82" y1="116" x2="75.5" y2="111.8" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Spoke 3 */}
            <line x1="54" y1="116" x2="60.5" y2="111.8" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Center hub */}
            <circle cx="68" cy="108" r="5" fill="#2C2C32" stroke="rgba(255,255,255,0.15)" strokeWidth="0.75" />
            <circle cx="68" cy="108" r="2" fill="#0D0D10" />
          </g>

          {/* ── Right reel ────────────────────────────────────── */}
          <g className="vcz-reel-right">
            {/* Outer ring */}
            <circle cx="132" cy="108" r="24" fill="#2C2C32" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            {/* Hub ring */}
            <circle cx="132" cy="108" r="16" fill="#1A1A1E" stroke="rgba(255,255,255,0.06)" strokeWidth="0.75" />
            {/* Spoke 1 */}
            <line x1="132" y1="92" x2="132" y2="100" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Spoke 2 */}
            <line x1="146" y1="116" x2="139.5" y2="111.8" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Spoke 3 */}
            <line x1="118" y1="116" x2="124.5" y2="111.8" stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.20)" : tint} strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
            {/* Center hub */}
            <circle cx="132" cy="108" r="5" fill="#2C2C32" stroke="rgba(255,255,255,0.15)" strokeWidth="0.75" />
            <circle cx="132" cy="108" r="2" fill="#0D0D10" />
          </g>

          {/* ── Tape path between reels (decorative) ──────────── */}
          {/* Left tape guide */}
          <rect x="58" y="140" width="6" height="4" rx="1" fill="rgba(255,255,255,0.08)" />
          {/* Right tape guide */}
          <rect x="136" y="140" width="6" height="4" rx="1" fill="rgba(255,255,255,0.08)" />
          {/* Tape strip across bottom of window */}
          <path
            d="M 61 142 Q 100 148 139 142"
            fill="none"
            stroke={tint === "#2A2A2E" ? "rgba(255,255,255,0.12)" : tint}
            strokeWidth="2"
            strokeOpacity="0.5"
          />

          {/* ── Tape head opening ─────────────────────────────── */}
          {/* Slot at bottom center of body */}
          <rect
            x="78"
            y="162"
            width="44"
            height="5"
            rx="2"
            fill="#0A0A0D"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="0.75"
          />

          {/* ── Corner screw holes ────────────────────────────── */}
          {/* Top-left */}
          <circle cx="22" cy="42" r="4" fill="#111114" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />
          <line x1="20" y1="40" x2="24" y2="44" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          <line x1="24" y1="40" x2="20" y2="44" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          {/* Top-right */}
          <circle cx="178" cy="42" r="4" fill="#111114" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />
          <line x1="176" y1="40" x2="180" y2="44" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          <line x1="180" y1="40" x2="176" y2="44" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          {/* Bottom-left */}
          <circle cx="22" cy="158" r="4" fill="#111114" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />
          <line x1="20" y1="156" x2="24" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          <line x1="24" y1="156" x2="20" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          {/* Bottom-right */}
          <circle cx="178" cy="158" r="4" fill="#111114" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />
          <line x1="176" y1="156" x2="180" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          <line x1="180" y1="156" x2="176" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />

          {/* ── Bottom edge — LOST TAPES text ─────────────────── */}
          <text
            x="100"
            y="176"
            textAnchor="middle"
            fill="rgba(255,255,255,0.18)"
            fontSize="5.5"
            fontFamily="Geist Mono, ui-monospace, monospace"
            letterSpacing="3.5"
          >
            LOST TAPES
          </text>
        </svg>
      </motion.div>
    </>
  );
}
