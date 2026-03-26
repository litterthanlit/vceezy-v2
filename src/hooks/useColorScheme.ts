"use client";

import { useState, useEffect, useCallback } from "react";
import { setThemeSwapCallback } from "@/lib/theme-transition";

const STORAGE_KEY = "vceezy-theme";

export function useColorScheme(): {
  scheme: "light" | "dark";
  toggle: () => void;
  setScheme: (scheme: "light" | "dark") => void;
} {
  const [scheme, setScheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as "light" | "dark" | null;
    const initial = stored || "light";
    setScheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  // Register the external setter so theme-transition.ts can update React state
  // after it swaps the DOM class at the midpoint.
  useEffect(() => {
    setThemeSwapCallback((incoming) => {
      setScheme(incoming);
    });
    return () => {
      setThemeSwapCallback(() => {});
    };
  }, []);

  const toggle = useCallback(() => {
    setScheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const applyScheme = useCallback((incoming: "light" | "dark") => {
    setScheme(incoming);
    document.documentElement.classList.toggle("dark", incoming === "dark");
    localStorage.setItem(STORAGE_KEY, incoming);
  }, []);

  return { scheme, toggle, setScheme: applyScheme };
}
