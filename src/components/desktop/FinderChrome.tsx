"use client";

import { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// ---------------------------------------------------------------------------
// Shared macOS (Sonoma, dark appearance) window chrome for desktop windows
// so they all read as the same system.
// ---------------------------------------------------------------------------

export const MAC_ACCENT = "#0A84FF";

// Native system font for window chrome — renders SF Pro on Apple devices,
// Segoe UI / Roboto elsewhere. Window *content* keeps the site's Geist.
export const MAC_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// Window surface tokens — sampled from Finder in dark mode
export const WINDOW_COLORS = {
  content: "#1E1E1E",
  sidebar: "rgba(38, 38, 40, 0.82)",
  separator: "rgba(0, 0, 0, 0.55)",
  hairline: "rgba(255, 255, 255, 0.06)",
};

// Outer 0.5px black edge + deep ambient shadow, like a key window
export const WINDOW_SHADOW =
  "0 0 0 0.5px rgba(0,0,0,0.85), 0 22px 70px 4px rgba(0,0,0,0.5), 0 8px 24px rgba(0,0,0,0.3)";

// Background windows sit "lower" — tighter, lighter shadow
export const WINDOW_SHADOW_INACTIVE =
  "0 0 0 0.5px rgba(0,0,0,0.7), 0 10px 30px rgba(0,0,0,0.32), 0 3px 10px rgba(0,0,0,0.2)";

/** Inner 0.5px highlight ring — sits above the content so children can't cover it. */
export function WindowHighlight() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
      style={{ boxShadow: "inset 0 0 0 0.5px rgba(255,255,255,0.18)" }}
    />
  );
}

// ---------------------------------------------------------------------------
// Traffic lights — glyphs appear when hovering the group, like the real thing.
// In a background window they turn gray until hovered.
// ---------------------------------------------------------------------------

const LIGHT_BASE =
  "relative w-3 h-3 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/70";

interface TrafficLightsProps {
  onClose?: () => void;
  onMinimize?: () => void;
  onZoom?: () => void;
  isZoomed?: boolean;
  inactive?: boolean;
  className?: string;
}

const INACTIVE_LIGHT = "bg-[#48484A] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.08)]";

export function TrafficLights({ onClose, onMinimize, onZoom, isZoomed, inactive, className = "" }: TrafficLightsProps) {
  return (
    <div className={`group/lights flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close window"
        className={`${LIGHT_BASE} ${inactive ? `${INACTIVE_LIGHT} group-hover/lights:bg-[#FF5F57]` : "bg-[#FF5F57] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.25)]"} cursor-default`}
      >
        <svg className="opacity-0 group-hover/lights:opacity-100" width="6" height="6" viewBox="0 0 6 6" aria-hidden>
          <path d="M1 1l4 4M5 1L1 5" stroke="rgba(77,0,0,0.75)" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onMinimize}
        aria-label="Minimize window"
        className={`${LIGHT_BASE} ${inactive ? `${INACTIVE_LIGHT} group-hover/lights:bg-[#FEBC2E]` : "bg-[#FEBC2E] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.25)]"} cursor-default`}
      >
        <svg className="opacity-0 group-hover/lights:opacity-100" width="6" height="6" viewBox="0 0 6 6" aria-hidden>
          <path d="M0.75 3h4.5" stroke="rgba(90,50,0,0.8)" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onZoom}
        disabled={!onZoom}
        aria-label={isZoomed ? "Restore window size" : "Zoom window"}
        className={`${LIGHT_BASE} ${inactive ? `${INACTIVE_LIGHT} group-hover/lights:bg-[#28C840]` : "bg-[#28C840] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.25)]"} cursor-default disabled:opacity-100`}
      >
        <svg className="opacity-0 group-hover/lights:opacity-100" width="6" height="6" viewBox="0 0 6 6" aria-hidden>
          <path d="M1 3.6V1h2.6zM5 2.4V5H2.4z" fill="rgba(0,70,0,0.75)" />
        </svg>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toolbar controls
// ---------------------------------------------------------------------------

export function ToolbarIconButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`h-7 min-w-7 px-1.5 flex items-center justify-center rounded-md transition-colors cursor-default
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/70
        disabled:text-white/20 disabled:hover:bg-transparent
        ${active ? "bg-white/[0.12] text-white/90" : "text-white/60 hover:bg-white/[0.07] hover:text-white/85"}`}
    >
      {children}
    </button>
  );
}

export function BackForward({
  canGoBack,
  canGoForward,
  onBack,
  onForward,
}: {
  canGoBack: boolean;
  canGoForward: boolean;
  onBack?: () => void;
  onForward?: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      <ToolbarIconButton label="Back" onClick={onBack} disabled={!canGoBack}>
        <ChevronLeft size={18} strokeWidth={2} />
      </ToolbarIconButton>
      <ToolbarIconButton label="Forward" onClick={onForward} disabled={!canGoForward}>
        <ChevronRight size={18} strokeWidth={2} />
      </ToolbarIconButton>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Folder icon — two-piece Big Sur+ folder with the darker back tab
// ---------------------------------------------------------------------------

export function FolderIcon({ className = "" }: { className?: string }) {
  const uid = useId();
  const back = `fi-back-${uid}`;
  const front = `fi-front-${uid}`;
  return (
    <svg className={className} viewBox="0 0 64 52" fill="none" aria-hidden>
      <defs>
        <linearGradient id={back} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3FA2F0" />
          <stop offset="1" stopColor="#2C87DB" />
        </linearGradient>
        <linearGradient id={front} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7CC8FD" />
          <stop offset="1" stopColor="#56ADF4" />
        </linearGradient>
      </defs>
      <path
        d="M3 7.5A3.5 3.5 0 016.5 4h14.3a3 3 0 012.1.9L26 8h31.5A3.5 3.5 0 0161 11.5V44a3.5 3.5 0 01-3.5 3.5h-51A3.5 3.5 0 013 44V7.5z"
        fill={`url(#${back})`}
      />
      <rect x="3" y="12.5" width="58" height="36" rx="3.5" fill={`url(#${front})`} />
      <path d="M6.5 13h51" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
      <path d="M6.5 48h51" stroke="rgba(0,40,100,0.25)" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Path bar — "Macintosh HD › Users › vceezy › Desktop"
// ---------------------------------------------------------------------------

function PathDriveGlyph() {
  return (
    <svg width="13" height="10" viewBox="0 0 13 10" aria-hidden>
      <rect x="0.5" y="1" width="12" height="8" rx="1.6" fill="#B8B8BC" />
      <rect x="0.5" y="6" width="12" height="3" rx="1.2" fill="#8E8E93" />
      <circle cx="10.2" cy="7.5" r="0.7" fill="#34C759" />
    </svg>
  );
}

function PathFolderGlyph() {
  return <FolderIcon className="w-[13px] h-[11px]" />;
}

export function PathBar({ segments }: { segments: string[] }) {
  const crumbs = ["Macintosh HD", "Users", "vceezy", ...segments];
  return (
    <nav
      aria-label="Path"
      className="hidden sm:flex items-center h-[26px] px-3 gap-1 text-[11px] text-white/55 overflow-hidden whitespace-nowrap"
      style={{ borderTop: `1px solid ${WINDOW_COLORS.separator}` }}
    >
      {crumbs.map((c, i) => (
        <span key={`${c}-${i}`} className="flex items-center gap-1 min-w-0">
          {i > 0 && (
            <ChevronRight size={10} strokeWidth={2.25} className="text-white/30 shrink-0" aria-hidden />
          )}
          {i === 0 ? <PathDriveGlyph /> : <PathFolderGlyph />}
          <span className={`truncate ${i === crumbs.length - 1 ? "text-white/80" : ""}`}>{c}</span>
        </span>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Status bar — centered item count, optional icon-size slider on the right
// ---------------------------------------------------------------------------

export function StatusBar({
  text,
  slider,
}: {
  text: string;
  slider?: { value: number; min: number; max: number; step: number; onChange: (v: number) => void };
}) {
  return (
    <div
      className="grid grid-cols-[1fr_auto_1fr] items-center h-[26px] px-3 text-[11px] text-white/50"
      style={{ borderTop: `1px solid ${WINDOW_COLORS.hairline}` }}
    >
      <span />
      <span className="truncate" aria-live="polite">{text}</span>
      <div className="hidden sm:flex justify-end">
        {slider && (
          <input
            type="range"
            aria-label="Icon size"
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={slider.value}
            onChange={(e) => slider.onChange(Number(e.target.value))}
            className="mac-slider w-[88px]"
            style={{ "--fill": `${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%` } as React.CSSProperties}
          />
        )}
      </div>
    </div>
  );
}
