"use client";

import React from "react";
import { IconAlertTriangle, IconCheckCircle, IconInfo, IconXCircle } from "./DashboardIcons";

type PageHeroProps = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badgeText?: string;
  badgeIcon?: string;
  rightContent?: React.ReactNode;
  tone?: "primary" | "success" | "warning" | "danger" | "info" | "dark" | "secondary" | "maroon";
  variant?: "default" | "campus";
  withSparkles?: boolean;
  style?: React.CSSProperties;
};

const statusChipMap: Record<NonNullable<PageHeroProps["tone"]>, { bg: string; text: string; border: string }> = {
  primary: { bg: "rgba(255,255,255,0.14)", text: "#ffffff", border: "rgba(255,255,255,0.28)" },
  secondary: { bg: "rgba(255,255,255,0.14)", text: "#ffffff", border: "rgba(255,255,255,0.28)" },
  maroon: { bg: "rgba(255,255,255,0.14)", text: "#ffffff", border: "rgba(255,255,255,0.28)" },
  info: { bg: "rgba(56,189,248,0.2)", text: "#e0f2fe", border: "rgba(125,211,252,0.4)" },
  success: { bg: "rgba(16,185,129,0.22)", text: "#d1fae5", border: "rgba(110,231,183,0.4)" },
  warning: { bg: "rgba(245,158,11,0.22)", text: "#fef3c7", border: "rgba(252,211,77,0.42)" },
  danger: { bg: "rgba(239,68,68,0.24)", text: "#fee2e2", border: "rgba(252,165,165,0.42)" },
  dark: { bg: "rgba(255,255,255,0.14)", text: "#f1f5f9", border: "rgba(255,255,255,0.28)" },
};

export function PageHero({
  title,
  subtitle,
  badgeText,
  rightContent,
  tone = "primary",
  variant = "default",
  style,
}: PageHeroProps) {
  const chip = statusChipMap[tone] ?? statusChipMap.primary;
  const isCampus = variant === "campus";

  return (
    <div
      className="reksa-page-hero flex flex-col md:flex-row md:items-center justify-between gap-4 w-full"
      style={{
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#062b66",
        borderRadius: 12,
        padding: isCampus ? "24px 28px" : "20px 24px",
        marginBottom: 20,
        border: "1px solid rgba(147, 197, 253, 0.22)",
        color: "#ffffff",
        boxShadow: "0 4px 16px rgba(6, 43, 102, 0.14)",
        ...style,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          background: "var(--md-accent-gold, #d97706)",
          zIndex: 2,
          pointerEvents: "none",
        }}
      />
      {isCampus && (
        <>
          <img
            src="/images/campus-stimi-yapmi.webp"
            alt=""
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center 35%",
              opacity: 0.18,
              pointerEvents: "none",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(90deg, rgba(6, 43, 102, 0.96) 0%, rgba(6, 43, 102, 0.88) 60%, rgba(6, 43, 102, 0.78) 100%)",
              pointerEvents: "none",
            }}
          />
        </>
      )}

      <div style={{ position: "relative", zIndex: 1, minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: subtitle ? 5 : 0 }}>
          <h1
            style={{
              fontWeight: 700,
              fontSize: isCampus ? "clamp(21px, 2.2vw, 25px)" : "clamp(19px, 1.9vw, 22px)",
              letterSpacing: "-0.02em",
              lineHeight: 1.25,
              margin: 0,
              color: "#ffffff",
            }}
          >
            {title}
          </h1>
          {badgeText && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                background: chip.bg,
                color: chip.text,
                border: `1px solid ${chip.border}`,
                borderRadius: 6,
                padding: "2px 8px",
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.4,
                letterSpacing: "0.02em",
                whiteSpace: "nowrap",
              }}
            >
              {badgeText}
            </span>
          )}
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 400,
              lineHeight: 1.5,
              color: "#dbeafe",
            }}
          >
            {subtitle}
          </div>
        )}
      </div>

      {rightContent && (
        <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
          {rightContent}
        </div>
      )}
    </div>
  );
}

type AlertNoticeProps = {
  title?: string;
  message: React.ReactNode;
  tone?: "success" | "error" | "warning" | "info" | "neutral";
  icon?: string;
};

export function AlertNotice({ title, message, tone = "info" }: AlertNoticeProps) {
  const styles = {
    success: {
      bg: "var(--md-success-container)",
      border: "color-mix(in srgb, var(--md-success) 26%, transparent)",
      color: "var(--md-success)",
      icon: <IconCheckCircle size={17} />,
    },
    error: {
      bg: "var(--md-error-container)",
      border: "color-mix(in srgb, var(--md-error) 26%, transparent)",
      color: "var(--md-error)",
      icon: <IconXCircle size={17} />,
    },
    warning: {
      bg: "var(--md-warning-container)",
      border: "color-mix(in srgb, var(--md-warning) 26%, transparent)",
      color: "var(--md-warning)",
      icon: <IconAlertTriangle size={17} />,
    },
    info: {
      bg: "var(--md-info-container)",
      border: "color-mix(in srgb, var(--md-info) 26%, transparent)",
      color: "var(--md-info)",
      icon: <IconInfo size={17} />,
    },
    neutral: {
      bg: "var(--md-surface-2)",
      border: "var(--md-outline-variant)",
      color: "var(--md-on-surface-variant)",
      icon: <IconInfo size={17} />,
    },
  };

  const { bg, border, color, icon } = styles[tone];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 10,
        padding: "12px 14px",
        marginBottom: 18,
      }}
    >
      <div style={{ color, display: "flex", marginTop: 1, flexShrink: 0 }}>{icon}</div>
      <div style={{ minWidth: 0, flex: 1 }}>
        {title && (
          <h3 style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", margin: 0, marginBottom: 2 }}>
            {title}
          </h3>
        )}
        <div style={{ fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.5, margin: 0 }}>
          {message}
        </div>
      </div>
    </div>
  );
}
