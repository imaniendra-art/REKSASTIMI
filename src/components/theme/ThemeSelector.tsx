"use client";

import { useTheme } from "@/components/providers/ThemeProvider";

export function ThemeSelector() {
  const { modeTheme, toggleMode } = useTheme();
  const isDark = modeTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleMode}
      title={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      aria-label={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      style={{
        height: 40,
        minWidth: 40,
        padding: "0 12px",
        borderRadius: "var(--md-radius-btn, 10px)",
        border: "1px solid var(--md-outline-variant)",
        background: "var(--md-surface-1)",
        color: "var(--md-on-surface)",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        fontSize: 12.5,
        fontWeight: 700,
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        transition: "background-color 0.18s ease, border-color 0.18s ease",
      }}
    >
      {isDark ? (
        <>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "#fbbf24" }}
          >
            <circle cx="12" cy="12" r="5" />
            <line x1="12" y1="1" x2="12" y2="3" />
            <line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" />
            <line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
          <span className="hidden sm:inline">Terang</span>
        </>
      ) : (
        <>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "var(--md-primary)" }}
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
          <span className="hidden sm:inline">Gelap</span>
        </>
      )}
    </button>
  );
}
