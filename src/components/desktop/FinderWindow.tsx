"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Monitor, Images, ShoppingBag, AtSign, LayoutGrid, List, Search, X, ChevronLeft } from "lucide-react";
import MerchMacOS from "./MerchMacOS";
import { FOLDER_CONTENT, FOLDER_CONTENT_THEME, FOLDER_TITLES } from "./FinderFolders";
import {
  BackForward,
  FolderIcon,
  MAC_ACCENT,
  MAC_FONT,
  PathBar,
  StatusBar,
  ToolbarIconButton,
  TrafficLights,
  WINDOW_COLORS,
  WINDOW_SHADOW,
  WINDOW_SHADOW_INACTIVE,
  WindowHighlight,
} from "./FinderChrome";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FinderWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onMouseDown: () => void;
  /** Key window (front-most and focused) vs. a background window */
  isActive?: boolean;
  style?: React.CSSProperties;
  initialTab?: "vceezy" | "gallery" | "merch";
}

type SidebarTab = "vceezy" | "gallery" | "merch" | "socials";
type ViewMode = "icons" | "list";

// A place the window can show: a sidebar location, or a folder opened from one
type Location = { tab: SidebarTab; folder?: string };

interface FinderItem {
  id: string;
  label: string;
  kind: "Folder" | "Web Link";
  modified: string;
  href?: string;
  image?: string;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const FINDER_FOLDERS: FinderItem[] = [
  { id: "about-vceezy", label: "What is VCEEZY", kind: "Folder", modified: "12 Mar 2026 at 10:24" },
  { id: "history", label: "History", kind: "Folder", modified: "4 Feb 2026 at 18:02" },
  { id: "collection-v1", label: "V1", kind: "Folder", modified: "21 Nov 2025 at 09:41" },
  { id: "collection-v2", label: "V2", kind: "Folder", modified: "8 Jan 2026 at 14:15" },
  { id: "liftoff", label: "Liftoff", kind: "Folder", modified: "30 Jan 2026 at 22:57" },
  { id: "lost-tapes", label: "Lost Tapes", kind: "Folder", modified: "17 Feb 2026 at 01:33" },
  { id: "team", label: "Team", kind: "Folder", modified: "2 Mar 2026 at 11:08" },
];

const SOCIAL_LINKS: FinderItem[] = [
  {
    id: "discord",
    label: "Discord",
    kind: "Web Link",
    modified: "Today at 09:00",
    href: "https://discord.gg/mTTGvTYKaQ",
    image: "/images/discord-icon.webp",
  },
  {
    id: "x",
    label: "X",
    kind: "Web Link",
    modified: "Today at 09:00",
    href: "https://x.com/VceezyNFT",
    image: "/images/x-icon.png",
  },
];

const SIDEBAR_ITEMS: { id: SidebarTab; label: string; Icon: typeof Monitor }[] = [
  { id: "vceezy", label: "Vceezy", Icon: Monitor },
  { id: "gallery", label: "Gallery", Icon: Images },
  { id: "merch", label: "Merch", Icon: ShoppingBag },
  { id: "socials", label: "Socials", Icon: AtSign },
];

const TAB_ITEMS: Partial<Record<SidebarTab, FinderItem[]>> = {
  vceezy: FINDER_FOLDERS,
  socials: SOCIAL_LINKS,
};

const ICON_SIZE = { min: 48, max: 128, step: 8, initial: 80 };

// ---------------------------------------------------------------------------
// Item icon
// ---------------------------------------------------------------------------

function ItemIcon({ item }: { item: FinderItem }) {
  if (item.kind === "Folder") {
    return <FolderIcon className="w-full h-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]" />;
  }
  return (
    <span className="block w-[80%] h-[80%] rounded-[22%] overflow-hidden bg-black shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_0_0_0.5px_rgba(255,255,255,0.12)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image}
        alt=""
        className={item.id === "x" ? "w-[70%] h-[70%] m-[15%] object-contain" : "w-full h-full object-cover"}
        draggable={false}
      />
    </span>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function FinderWindow({
  isOpen,
  onClose,
  onMinimize,
  onMouseDown,
  isActive = true,
  style,
  initialTab = "vceezy",
}: FinderWindowProps) {
  const [history, setHistory] = useState<{ stack: Location[]; index: number }>({
    stack: [{ tab: initialTab }],
    index: 0,
  });
  const [search, setSearch] = useState("");
  const [view, setView] = useState<ViewMode>("icons");
  const [iconSize, setIconSize] = useState(ICON_SIZE.initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });
  const searchRef = useRef<HTMLInputElement>(null);

  const location = history.stack[history.index];
  const activeTab = location.tab;
  const tabLabel = SIDEBAR_ITEMS.find((s) => s.id === activeTab)?.label ?? "";
  const openFolder = location.folder;
  const activeLabel = openFolder ? FOLDER_TITLES[openFolder] ?? "" : tabLabel;
  const items = openFolder ? undefined : TAB_ITEMS[activeTab];
  const contentRef = useRef<HTMLDivElement>(null);
  const filteredItems = items?.filter((f) => f.label.toLowerCase().includes(search.toLowerCase())) ?? [];

  // Sync when the parent changes initialTab (e.g. dock Photos icon) —
  // even if Finder is already open on a different tab
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setHistory({ stack: [{ tab: initialTab }], index: 0 });
    setSearch("");
    setSelectedId(null);
  }

  // Reset position and zoom each time the window opens
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setPos({ x: 0, y: 0 });
      setZoomed(false);
    }
  }

  function go(next: Location) {
    setSearch("");
    setSelectedId(null);
    contentRef.current?.scrollTo({ top: 0 });
    if (next.tab === location.tab && next.folder === location.folder) return;
    setHistory((h) => ({ stack: [...h.stack.slice(0, h.index + 1), next], index: h.index + 1 }));
  }

  function step(delta: -1 | 1) {
    const nextIndex = Math.min(Math.max(history.index + delta, 0), history.stack.length - 1);
    const next = history.stack[nextIndex];
    setSearch("");
    // Like Finder: going back out of a folder leaves that folder selected
    setSelectedId(location.folder && !next.folder && next.tab === location.tab ? location.folder : null);
    contentRef.current?.scrollTo({ top: 0 });
    setHistory((h) => ({ ...h, index: nextIndex }));
  }

  function openItem(item: FinderItem) {
    if (item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer");
    } else {
      go({ tab: activeTab, folder: item.id });
    }
  }

  // Finder semantics: click selects, double-click (or Return) opens.
  // Touch has no double-click, so a tap opens directly.
  function handleItemPointerUp(e: React.PointerEvent, item: FinderItem) {
    if (e.pointerType === "touch") openItem(item);
  }

  function handleItemKeyDown(e: React.KeyboardEvent, item: FinderItem) {
    if (e.key === "Enter" || (e.key === "ArrowDown" && e.metaKey)) {
      e.preventDefault();
      openItem(item);
    }
  }

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (zoomed || target.closest("button") || target.closest("input")) return;
    e.preventDefault();
    onMouseDown();
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };

    const onMove = (ev: PointerEvent) => {
      setPos({
        x: dragRef.current.origX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (ev.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const toggleZoom = () => {
    setPos({ x: 0, y: 0 });
    setZoomed((z) => !z);
  };

  const windowActive = isActive;
  // Background windows show selection in gray instead of the accent
  const selectionColor = isActive ? MAC_ACCENT : "rgba(255,255,255,0.2)";

  const statusText = items
    ? selectedId && filteredItems.some((i) => i.id === selectedId)
      ? `1 of ${filteredItems.length} selected, 1.74 TB available`
      : `${filteredItems.length} ${filteredItems.length === 1 ? "item" : "items"}, 1.74 TB available`
    : "1.74 TB available";

  const lights = (
    <TrafficLights
      onClose={onClose}
      onMinimize={onMinimize}
      onZoom={toggleZoom}
      isZoomed={zoomed}
      inactive={!isActive}
    />
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={`fixed inset-x-0 top-[72px] bottom-[var(--dock-clearance,180px)] z-[9995] flex justify-center pointer-events-none ${
            zoomed ? "items-stretch px-3" : "items-center px-3 sm:px-0"
          }`}
          style={style}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog"
            aria-label={`Finder — ${activeLabel}`}
            className={`relative overflow-hidden flex select-none pointer-events-auto rounded-xl text-white ${
              zoomed
                ? "w-full h-full"
                : "w-full h-full sm:w-[88vw] sm:max-w-[1180px] sm:max-h-[820px]"
            }`}
            style={{
              background: "rgba(24,24,26,0.55)",
              backdropFilter: "blur(40px) saturate(1.8)",
              WebkitBackdropFilter: "blur(40px) saturate(1.8)",
              boxShadow: isActive ? WINDOW_SHADOW : WINDOW_SHADOW_INACTIVE,
              fontFamily: MAC_FONT,
              // Drag offset uses `translate` so it composes with the motion transform
              translate: `${pos.x}px ${pos.y}px`,
            }}
            initial={{ y: 20, opacity: 0, filter: "blur(4px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 20, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onPointerDownCapture={onMouseDown}
          >
            <WindowHighlight />

            {/* ------------------------------------------------------------- */}
            {/* Sidebar — full height, translucent, hidden on mobile           */}
            {/* ------------------------------------------------------------- */}
            <aside
              className="hidden sm:flex w-[200px] shrink-0 flex-col"
              style={{ background: WINDOW_COLORS.sidebar, borderRight: `1px solid ${WINDOW_COLORS.separator}` }}
            >
              <div
                className="flex items-center h-[52px] px-[18px] shrink-0"
                onPointerDown={handleTitlePointerDown}
              >
                {lights}
              </div>

              <nav aria-label="Sidebar" className="flex-1 overflow-y-auto px-2.5 pb-3">
                <h2 className="text-[11px] font-medium text-white/40 px-2 pt-1 pb-1">Favourites</h2>
                <ul className="space-y-px">
                  {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
                    const isActive = activeTab === id && !openFolder;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => go({ tab: id })}
                          aria-current={isActive ? "page" : undefined}
                          className={`w-full h-7 flex items-center gap-2 px-2 rounded-md text-[13px] text-left cursor-default transition-colors
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/70
                            ${isActive ? "bg-white/[0.12] text-white" : "text-white/85 hover:bg-white/[0.05]"}`}
                        >
                          <Icon
                            size={16}
                            strokeWidth={1.75}
                            color={windowActive ? MAC_ACCENT : "rgba(255,255,255,0.45)"}
                            className="shrink-0 transition-colors"
                            aria-hidden
                          />
                          <span className="truncate">{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>

            {/* ------------------------------------------------------------- */}
            {/* Right column — toolbar, content, path bar, status bar          */}
            {/* ------------------------------------------------------------- */}
            <div className="flex-1 min-w-0 flex flex-col" style={{ background: WINDOW_COLORS.content }}>
              {/* Mobile: traffic lights + segmented tabs */}
              <div className="sm:hidden shrink-0" style={{ borderBottom: `1px solid ${WINDOW_COLORS.separator}` }}>
                <div className="flex items-center gap-3 px-4 pt-3.5 pb-2.5 min-w-0">
                  {lights}
                  {openFolder && (
                    <button
                      type="button"
                      onClick={() => go({ tab: activeTab })}
                      className="flex items-center gap-0.5 -ml-1 text-[14px] text-[#0A84FF]"
                    >
                      <ChevronLeft size={18} strokeWidth={2} aria-hidden />
                      {tabLabel}
                    </button>
                  )}
                  <span className="text-[14px] font-semibold text-white/90 truncate">{activeLabel}</span>
                </div>
                <div role="tablist" className="mx-3 mb-2.5 flex p-0.5 rounded-lg bg-white/[0.07]">
                  {SIDEBAR_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      role="tab"
                      aria-selected={activeTab === item.id}
                      onClick={() => go({ tab: item.id })}
                      className={`flex-1 h-7 text-[12px] font-medium rounded-md transition-colors ${
                        activeTab === item.id ? "bg-white/[0.16] text-white shadow-sm" : "text-white/55"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toolbar (desktop) — unified with the title, like Finder */}
              <div
                className="hidden sm:flex items-center h-[52px] pl-3 pr-3 gap-2 shrink-0"
                style={{ borderBottom: `1px solid ${WINDOW_COLORS.separator}` }}
                onPointerDown={handleTitlePointerDown}
                onDoubleClick={(e) => {
                  if (!(e.target as HTMLElement).closest("button, input")) toggleZoom();
                }}
              >
                <BackForward
                  canGoBack={history.index > 0}
                  canGoForward={history.index < history.stack.length - 1}
                  onBack={() => step(-1)}
                  onForward={() => step(1)}
                />
                <h1
                  className={`ml-1 text-[15px] font-semibold truncate pointer-events-none transition-colors ${
                    isActive ? "text-white/90" : "text-white/45"
                  }`}
                >
                  {activeLabel}
                </h1>

                <div className="flex-1" />

                {/* View switcher */}
                <div className="flex items-center gap-0.5 shrink-0" role="group" aria-label="View">
                  <ToolbarIconButton
                    label="as Icons"
                    active={!!items && view === "icons"}
                    disabled={!items}
                    onClick={() => setView("icons")}
                  >
                    <LayoutGrid size={16} strokeWidth={1.75} />
                  </ToolbarIconButton>
                  <ToolbarIconButton
                    label="as List"
                    active={!!items && view === "list"}
                    disabled={!items}
                    onClick={() => setView("list")}
                  >
                    <List size={17} strokeWidth={1.75} />
                  </ToolbarIconButton>
                </div>

                {/* Search field */}
                <label className="relative flex items-center shrink-0 ml-2">
                  <span className="sr-only">Search {activeLabel}</span>
                  <Search size={13} strokeWidth={2} className="absolute left-2 text-white/40 pointer-events-none" aria-hidden />
                  <input
                    ref={searchRef}
                    type="search"
                    value={search}
                    disabled={!items}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setSelectedId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setSearch("");
                    }}
                    placeholder={openFolder ? `Search “${tabLabel}”` : "Search"}
                    className="h-7 w-[180px] pl-7 pr-6 rounded-md bg-white/[0.07] text-[13px] text-white/90 placeholder:text-white/35 outline-none
                      shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.08)] focus:shadow-[0_0_0_3px_rgba(10,132,255,0.5)]
                      disabled:opacity-40 [&::-webkit-search-cancel-button]:hidden transition-shadow"
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch("");
                        searchRef.current?.focus();
                      }}
                      className="absolute right-1.5 w-3.5 h-3.5 rounded-full bg-white/35 text-[#1E1E1E] flex items-center justify-center"
                    >
                      <X size={9} strokeWidth={3} />
                    </button>
                  )}
                </label>
              </div>

              {/* Main content */}
              <div
                ref={contentRef}
                className="flex-1 min-h-0 overflow-y-auto"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null);
                }}
              >
                {items && view === "icons" && (
                  <div
                    role="listbox"
                    aria-label={activeLabel}
                    className="grid content-start gap-y-3 p-5 sm:p-6 [--icon:var(--icon-user)] max-sm:[--icon:56px]"
                    style={{
                      "--icon-user": `${iconSize}px`,
                      gridTemplateColumns: "repeat(auto-fill, calc(var(--icon) + 40px))",
                    } as React.CSSProperties}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) setSelectedId(null);
                    }}
                  >
                    {filteredItems.map((item, i) => {
                      const selected = selectedId === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          aria-label={`${item.label}, ${item.kind}`}
                          initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
                          onClick={() => setSelectedId(item.id)}
                          onFocus={() => setSelectedId(item.id)}
                          onDoubleClick={() => openItem(item)}
                          onPointerUp={(e) => handleItemPointerUp(e, item)}
                          onKeyDown={(e) => handleItemKeyDown(e, item)}
                          className="flex flex-col items-center gap-1 cursor-default focus-visible:outline-none"
                        >
                          <span
                            className={`flex items-center justify-center p-1 rounded-md transition-colors ${
                              selected ? "bg-white/[0.12]" : ""
                            }`}
                            style={{ width: "calc(var(--icon) + 8px)", height: "calc(var(--icon) * 0.84 + 8px)" }}
                          >
                            <ItemIcon item={item} />
                          </span>
                          <span
                            className={`max-w-full px-1.5 py-px rounded text-[12px] leading-[16px] text-center line-clamp-2 break-words ${
                              selected ? "text-white" : "text-white/90"
                            }`}
                            style={selected ? { background: selectionColor } : undefined}
                          >
                            {item.label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {items && view === "list" && (
                  <div role="listbox" aria-label={activeLabel} className="text-[13px]">
                    <div
                      aria-hidden
                      className="sticky top-0 z-[1] grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_70px_minmax(0,1fr)] gap-3 h-7 items-center px-5 text-[11px] font-medium text-white/50"
                      style={{ background: WINDOW_COLORS.content, borderBottom: `1px solid ${WINDOW_COLORS.hairline}` }}
                    >
                      <span>Name</span>
                      <span>Date Modified</span>
                      <span className="text-right">Size</span>
                      <span>Kind</span>
                    </div>
                    <div className="px-2.5 py-1">
                      {filteredItems.map((item, i) => {
                        const selected = selectedId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            aria-label={`${item.label}, ${item.kind}`}
                            onClick={() => setSelectedId(item.id)}
                            onFocus={() => setSelectedId(item.id)}
                            onDoubleClick={() => openItem(item)}
                            onPointerUp={(e) => handleItemPointerUp(e, item)}
                            onKeyDown={(e) => handleItemKeyDown(e, item)}
                            className={`w-full grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_70px_minmax(0,1fr)] gap-3 h-6 items-center px-2.5 rounded-[5px] text-left cursor-default focus-visible:outline-none ${
                              selected ? "text-white" : i % 2 === 1 ? "bg-white/[0.035]" : ""
                            }`}
                            style={selected ? { background: selectionColor } : undefined}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="w-4 h-4 shrink-0 flex items-center justify-center">
                                <ItemIcon item={item} />
                              </span>
                              <span className="truncate text-white/90">{item.label}</span>
                            </span>
                            <span className={`truncate ${selected ? "text-white/85" : "text-white/50"}`}>{item.modified}</span>
                            <span className={`text-right ${selected ? "text-white/85" : "text-white/50"}`}>--</span>
                            <span className={`truncate ${selected ? "text-white/85" : "text-white/50"}`}>{item.kind}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {items && filteredItems.length === 0 && (
                  <p className="py-16 text-center text-[13px] text-white/35">
                    No results for &ldquo;{search}&rdquo;
                  </p>
                )}

                {/* ---- Gallery ---- */}
                {activeTab === "gallery" && !openFolder && (
                  <div className="flex flex-col items-center justify-center h-full text-center px-6">
                    <Images size={40} strokeWidth={1.25} className="text-white/20 mb-4" aria-hidden />
                    <h3 className="text-[15px] font-medium text-white/70 mb-1.5">Coming Soon</h3>
                    <p className="text-[13px] text-white/40 max-w-xs leading-relaxed">
                      Community art, collectible previews and exclusive visual content will live here.
                    </p>
                  </div>
                )}

                {/* ---- Opened folder ---- */}
                {openFolder && (
                  <motion.div
                    key={openFolder}
                    className="px-5 py-6 sm:px-12 sm:py-10 select-text"
                    style={{ ...FOLDER_CONTENT_THEME, fontFamily: "var(--font-body)" }}
                    initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ type: "spring", stiffness: 100, damping: 30 }}
                  >
                    {FOLDER_CONTENT[openFolder]}
                  </motion.div>
                )}

                {/* ---- Merch ---- */}
                {activeTab === "merch" && !openFolder && <MerchMacOS />}
              </div>

              <div className="shrink-0">
                <PathBar segments={openFolder ? [tabLabel, activeLabel] : [tabLabel]} />
                <StatusBar
                  text={statusText}
                  slider={
                    items && view === "icons"
                      ? { ...ICON_SIZE, value: iconSize, onChange: setIconSize }
                      : undefined
                  }
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
