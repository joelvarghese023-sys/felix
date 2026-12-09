"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";

export type ThemeMode = "dark" | "light";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({
  children,
  initialTheme = "dark",
}: {
  children: React.ReactNode;
  initialTheme?: ThemeMode;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);

  const applyThemeToDom = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("musicbyfelix-theme", next);
      document.cookie = `musicbyfelix-theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("musicbyfelix-theme");
      if (saved === "light" || saved === "dark") {
        applyThemeToDom(saved);
        if (saved !== initialTheme) {
          queueMicrotask(() => setThemeState(saved));
        }
      } else {
        applyThemeToDom(initialTheme);
      }
    } catch {
      applyThemeToDom(initialTheme);
    }
  }, [applyThemeToDom, initialTheme]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      applyThemeToDom(next);
      // Sync to authenticated listener profile silently if signed in
      fetch("/api/listener/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: { theme: next } }),
      }).catch(() => {});
    },
    [applyThemeToDom]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
