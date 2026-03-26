"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";
import { useColorScheme } from "@/hooks/useColorScheme";

const NAV_LINKS = [
  { label: "History", darkLabel: "ARCHIVE", href: "/#history" },
  { label: "Lost Tapes", darkLabel: "LOST_TAPES", href: "/#lost-tapes" },
  { label: "Player", darkLabel: "PLAYER", href: "/player" },
  { label: "Collection", darkLabel: "COLLECTION", href: "/collection" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { scheme, toggle: toggleTheme } = useColorScheme();
  const isHome = pathname === "/";

  // Show navbar on scroll up, hide on scroll down
  // On homepage: stay hidden until user scrolls past the video intro
  const [navVisible, setNavVisible] = useState(!isHome);
  const lastY = useRef(0);
  const passedIntro = useRef(!isHome);

  useEffect(() => {
    lastY.current = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;

      // On homepage, don't show until past the video section
      if (!passedIntro.current) {
        if (y > window.innerHeight * 2) {
          passedIntro.current = true;
        } else {
          lastY.current = y;
          return;
        }
      }

      if (Math.abs(y - lastY.current) > 5) {
        setNavVisible(y < lastY.current);
        lastY.current = y;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: "-100%", opacity: 0 }}
      animate={{
        y: navVisible ? "0%" : "-100%",
        opacity: navVisible ? 1 : 0,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-[9999]",
        "pt-[env(safe-area-inset-top)]",
        "bg-bg/85 backdrop-blur-xl dark:backdrop-blur-none dark:bg-bg",
        "shadow-[0_1px_0_rgba(0,0,0,0.04)] dark:shadow-none",
        "border-b border-transparent dark:border-border"
      )}
      style={{ pointerEvents: navVisible ? "auto" : "none" }}
    >
      <div className="flex items-center justify-between px-5 sm:px-8 h-16 dark:h-12 max-w-7xl mx-auto dark:mx-0">
        {/* Brand */}
        <Link href="/" className="flex items-center group">
          {/* Light mode: SVG logo */}
          <Image
            src="/vceezy-logo.svg"
            alt="VCEEZY"
            width={90}
            height={40}
            priority
            className="dark:hidden transition-opacity duration-150 group-hover:opacity-70"
          />
          {/* Dark mode: text treatment */}
          <span
            className={cn(
              "hidden dark:inline",
              "font-display font-normal tracking-[3px] text-[10px] text-accent dark:group-hover:opacity-100",
              "transition-opacity duration-150"
            )}
          >
            VCEEZY
          </span>
        </Link>

        {/* Right side — nav links + connect button pushed right */}
        <div className="flex items-center gap-8 dark:gap-6">
          {/* Nav links — desktop */}
          <div className="hidden md:flex items-center gap-7 dark:gap-6">
            {NAV_LINKS.map(({ label, darkLabel, href }) => {
              const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative text-[13px] dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px]",
                    "transition-colors duration-150",
                    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                    isActive
                      ? "text-text-primary dark:text-text-secondary font-medium dark:font-normal"
                      : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary font-normal dark:font-normal"
                  )}
                >
                  <span className="dark:hidden">{label}</span>
                  <span className="hidden dark:inline">{darkLabel}</span>
                </Link>
              );
            })}
          </div>

          {/* Theme toggle — hidden for now, uncomment when dark mode is ready
          <button
            type="button"
            aria-label={`Switch to ${scheme === "light" ? "dark" : "light"} mode`}
            onClick={toggleTheme}
            className="p-2 rounded-full text-text-muted hover:text-text-primary transition-colors"
          >
            {scheme === "light" ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M8 1v1m0 12v1m7-7h-1M2 8H1m12.07-4.07-.71.71M3.64 12.36l-.71.71m10.14 0-.71-.71M3.64 3.64l-.71-.71" />
                <circle cx="8" cy="8" r="3" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M14 9.35A6 6 0 116.65 2 4.5 4.5 0 0014 9.35z" />
              </svg>
            )}
          </button>
          */}

          <ConnectButton />

          {/* Hamburger */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={cn(
              "md:hidden p-2.5 rounded-lg",
              "text-text-secondary hover:text-text-primary hover:bg-accent-soft",
              "dark:hover:bg-transparent dark:hover:text-text-secondary",
              "transition-colors duration-150",
              "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            )}
          >
            {/* Light mode — clean SVG */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              aria-hidden="true"
              className="dark:hidden"
            >
              {menuOpen ? (
                <path
                  d="M4 4l10 10M14 4L4 14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2 4.5h14M2 9h14M2 13.5h14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}
            </svg>
            {/* Dark mode — text glyph */}
            <span className="hidden dark:inline text-base leading-none">☰</span>
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div
          className={cn(
            "md:hidden flex flex-col",
            // Light: rounded card with shadow, floating below the bar
            "mx-3 mb-3 rounded-[--radius-panel] shadow-[--shadow-dropdown]",
            "bg-surface dark:bg-bg dark:rounded-none dark:shadow-none dark:mx-0 dark:mb-0",
            "border border-border",
            "px-4 py-3 gap-1 dark:gap-4 dark:px-4 dark:py-3"
          )}
        >
          {NAV_LINKS.map(({ label, darkLabel, href }) => {
            const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  // Light: row with hover background
                  "flex items-center gap-2 px-3 py-2.5 rounded-lg dark:rounded-none dark:px-0 dark:py-0",
                  "text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px]",
                  "transition-colors duration-150",
                  "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                  isActive
                    ? "bg-accent-soft text-text-primary font-medium dark:bg-transparent dark:text-text-secondary dark:font-normal"
                    : "text-text-secondary hover:bg-accent-soft hover:text-text-primary font-normal dark:font-normal dark:text-text-muted dark:hover:bg-transparent dark:hover:text-text-secondary"
                )}
              >
                <span className="dark:hidden">{label}</span>
                <span className="hidden dark:inline">{darkLabel}</span>
              </Link>
            );
          })}
        </div>
      )}
    </motion.nav>
  );
}
