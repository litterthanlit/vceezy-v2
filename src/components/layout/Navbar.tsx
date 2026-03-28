"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import VceezyLogo from "@/components/layout/VceezyLogo";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useColorScheme } from "@/hooks/useColorScheme";

const NAV_LINKS = [
  { label: "Lost Tapes", darkLabel: "LOST_TAPES", href: "/#lost-tapes" },
  { label: "Player", darkLabel: "PLAYER", href: "/player" },
  { label: "Collection", darkLabel: "COLLECTION", href: "/collection" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { scheme } = useColorScheme();
  const isDark = scheme === "dark";
  const isHome = pathname === "/";

  // Show navbar on scroll up, hide on scroll down (desktop only)
  // On mobile: always visible after passing video intro
  // On homepage in light mode: stay hidden until user scrolls past the video intro
  // In dark mode: always visible (no video intro)
  const [navVisible, setNavVisible] = useState(!isHome || isDark);
  const lastY = useRef(0);
  const passedIntro = useRef(!isHome || isDark);
  const isMobile = useRef(false);

  // Force navbar visible when switching to dark mode
  useEffect(() => {
    if (isDark) {
      setNavVisible(true);
      passedIntro.current = true;
    }
  }, [isDark]);

  useEffect(() => {
    isMobile.current = window.innerWidth < 768;
    lastY.current = window.scrollY;

    // On mobile, show navbar immediately (no video intro gate)
    if (isMobile.current) {
      passedIntro.current = true;
      setNavVisible(true);
    }

    const onResize = () => {
      isMobile.current = window.innerWidth < 768;
      if (isMobile.current && !passedIntro.current) {
        passedIntro.current = true;
        setNavVisible(true);
      }
    };

    const onScroll = () => {
      const y = window.scrollY;

      // If macOS desktop is active (light mode homepage), keep navbar hidden
      if (document.body.classList.contains("desktop-active")) {
        setNavVisible(false);
        return;
      }

      // On homepage in light mode, don't show until past the video section
      if (!passedIntro.current) {
        const threshold = isMobile.current ? window.innerHeight * 0.4 : window.innerHeight * 2;
        if (y > threshold) {
          passedIntro.current = true;
          setNavVisible(true);
        } else {
          lastY.current = y;
          return;
        }
      }

      // Mobile: always visible after intro
      if (isMobile.current) {
        setNavVisible(true);
        lastY.current = y;
        return;
      }

      // Desktop: hide on scroll down, show on scroll up
      if (Math.abs(y - lastY.current) > 5) {
        setNavVisible(y < lastY.current);
        lastY.current = y;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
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
        "bg-bg/85 backdrop-blur-xl dark:backdrop-blur-none dark:bg-[#0c0c0f]",
        "shadow-[0_1px_0_rgba(0,0,0,0.04)] dark:shadow-none",
        "border-b border-transparent dark:border-border"
      )}
      style={{ pointerEvents: navVisible ? "auto" : "none" }}
    >
      <div className="flex items-center justify-between px-5 sm:px-8 h-16 dark:h-14 max-w-7xl mx-auto">
        {/* Brand */}
        <Link href="/" className="flex items-center group">
          {/* Light mode: inline SVG logo with pulse animation */}
          <VceezyLogo className="dark:hidden text-text-primary" />
          {/* Dark mode: OG logo */}
          <img
            src="/images/vceezy-nav-logo-og.svg"
            alt="VCEEZY"
            className="hidden dark:inline h-5 w-auto"
          />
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
                    "relative text-[13px] dark:text-sm dark:uppercase tracking-normal dark:tracking-[2px]",
                    "transition-colors duration-150",
                    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                    isActive
                      ? "text-text-primary dark:text-text-secondary font-medium dark:font-normal"
                      : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary font-normal dark:font-normal",
                    !darkLabel && "dark:hidden"
                  )}
                >
                  <span className="dark:hidden">{label}</span>
                  {darkLabel && <span className="hidden dark:inline">{darkLabel}</span>}
                </Link>
              );
            })}
          </div>

          {/* Theme toggle */}
          <ThemeToggle />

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
                  "text-sm dark:text-sm dark:uppercase tracking-normal dark:tracking-[2px]",
                  "transition-colors duration-150",
                  "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                  isActive
                    ? "bg-accent-soft text-text-primary font-medium dark:bg-transparent dark:text-text-secondary dark:font-normal"
                    : "text-text-secondary hover:bg-accent-soft hover:text-text-primary font-normal dark:font-normal dark:text-text-muted dark:hover:bg-transparent dark:hover:text-text-secondary",
                  !darkLabel && "dark:hidden"
                )}
              >
                <span className="dark:hidden">{label}</span>
                {darkLabel && <span className="hidden dark:inline">{darkLabel}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </motion.nav>
  );
}
