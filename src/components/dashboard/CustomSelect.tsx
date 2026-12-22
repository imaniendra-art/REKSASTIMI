"use client";

import { useState, type CSSProperties, useRef, useEffect } from "react";
import { IconChevronDown, IconFilter, IconSearch } from "./DashboardIcons";

type CustomSelectProps = {
  icon?: string;
  label?: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: CSSProperties;
};

export function CustomSelect({
  label = "Filter",
  value,
  options,
  onChange,
  placeholder,
  style,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((option) => option.value === value) || (placeholder ? null : options[0]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: "relative", ...style }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        style={{
          ...controlShellStyle,
          width: "100%",
          cursor: "pointer",
          borderColor: open ? "var(--md-primary)" : "var(--md-outline-variant)",
          boxShadow: open ? "0 0 0 3px var(--theme-ring)" : "none",
          textAlign: "left",
          fontFamily: "inherit",
        }}
      >
        <span style={iconBoxStyle}>
          <IconFilter size={14} />
        </span>
        <span style={{ minWidth: 0, flex: 1 }}>
          {label && <span style={controlLabelStyle}>{label}</span>}
          <span style={selectedValueStyle}>{selected ? selected.label : placeholder || ""}</span>
        </span>
        <span
          style={{
            display: "flex",
            color: "var(--md-on-surface-variant)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 160ms ease",
            flexShrink: 0,
          }}
        >
          <IconChevronDown size={15} />
        </span>
      </button>

      {open && (
        <div style={dropdownPanelStyle}>
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={`${label}-${option.value || "all"}`}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={{
                  ...dropdownOptionStyle,
                  background: active ? "var(--md-primary-container)" : "transparent",
                  color: active ? "var(--md-on-primary-container)" : "var(--md-on-surface)",
                }}
              >
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {option.label}
                </span>
                {active && <span style={activeDotStyle} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CustomInput({
  label = "Pencarian",
  value,
  onChange,
  placeholder = "Pencarian...",
  style,
}: {
  icon?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: CSSProperties;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <div
      style={{
        ...controlShellStyle,
        borderColor: focused ? "var(--md-primary)" : "var(--md-outline-variant)",
        boxShadow: focused ? "0 0 0 3px var(--theme-ring)" : "none",
        ...style,
      }}
    >
      <span style={iconBoxStyle}>
        <IconSearch size={14} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        {label && <label style={controlLabelStyle}>{label}</label>}
        <input
          style={inputStyle}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>
    </div>
  );
}

const controlShellStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  minHeight: 48,
  borderRadius: 10,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  padding: "6px 12px",
  transition: "border-color 150ms ease, box-shadow 150ms ease",
};

const iconBoxStyle: CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: 8,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "var(--md-surface-2)",
  color: "var(--md-on-surface-variant)",
  flexShrink: 0,
};

const controlLabelStyle: CSSProperties = {
  display: "block",
  marginBottom: 1,
  fontSize: 10,
  fontWeight: 700,
  color: "var(--md-on-surface-variant)",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const inputStyle: CSSProperties = {
  width: "100%",
  border: "none",
  background: "transparent",
  padding: 0,
  fontSize: 13,
  fontWeight: 600,
  color: "var(--md-on-surface)",
  outline: "none",
  fontFamily: "inherit",
};

const selectedValueStyle: CSSProperties = {
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 13,
  fontWeight: 600,
  color: "var(--md-on-surface)",
};

const dropdownPanelStyle: CSSProperties = {
  position: "absolute",
  zIndex: 35,
  top: "calc(100% + 6px)",
  left: 0,
  right: 0,
  maxHeight: 260,
  overflowY: "auto",
  borderRadius: 12,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  boxShadow: "var(--md-shadow-3)",
  padding: 6,
};

const dropdownOptionStyle: CSSProperties = {
  width: "100%",
  minHeight: 36,
  borderRadius: 8,
  border: "none",
  padding: "8px 10px",
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 13,
  fontWeight: 600,
  textAlign: "left",
  cursor: "pointer",
  fontFamily: "inherit",
};

const activeDotStyle: CSSProperties = {
  width: 7,
  height: 7,
  borderRadius: "50%",
  background: "var(--md-primary)",
  flexShrink: 0,
};
