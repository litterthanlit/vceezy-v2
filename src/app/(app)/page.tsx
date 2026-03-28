"use client";

// VCEEZY Home Page — Dual-layout marketing page
//
// Light mode: macOS Catalina-inspired desktop with dock navigation
// Dark mode: terminal/hacker aesthetic (preserved exactly from previous design)
//
// The original scrollable LightHomePage is archived at:
// src/components/desktop/LightHomePageArchive.tsx

import DarkTerminal from "@/components/terminal/DarkTerminal";
import MacOSDesktop from "@/components/desktop/MacOSDesktop";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function HomePage() {
  const { scheme } = useColorScheme();
  const isDark = scheme === "dark";

  return (
    <>
      {!isDark && <MacOSDesktop />}
      {isDark && <DarkTerminal key="dark-terminal" />}
    </>
  );
}
