"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ModeTheme = "light" | "dark";

interface ThemeContextType {
  modeTheme: ModeTheme;
  setModeTheme: (mode: ModeTheme) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  modeTheme: "light",
  setModeTheme: () => {},
  toggleMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [modeTheme, setModeThemeState] = useState<ModeTheme>("light");

  useEffect(() => {
    const savedMode = localStorage.getItem("reksa_mode_theme") as ModeTheme | null;
    const initialMode: ModeTheme = savedMode === "dark" || savedMode === "light" ? savedMode : "light";

    // Clean up legacy multi-color theme storage/attribute
    localStorage.removeItem("reksa_color_theme");
    document.documentElement.removeAttribute("data-theme");

    setModeThemeState(initialMode);
    applyMode(initialMode);
  }, []);

  const applyMode = (mode: ModeTheme) => {
    const root = document.documentElement;
    root.setAttribute("data-mode", mode);
    if (mode === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  };

  const setModeTheme = (mode: ModeTheme) => {
    setModeThemeState(mode);
    localStorage.setItem("reksa_mode_theme", mode);
    applyMode(mode);
  };

  const toggleMode = () => {
    setModeTheme(modeTheme === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider value={{ modeTheme, setModeTheme, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
