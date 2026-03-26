"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "vceezy-theme";

export function useColorScheme(): {
  scheme: "light" | "dark";
  toggle: () => void;
} {
  const [scheme, setScheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as "light" | "dark" | null;
    const initial = stored || "light";
    setScheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggle = useCallback(() => {
    setScheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return { scheme, toggle };
}
