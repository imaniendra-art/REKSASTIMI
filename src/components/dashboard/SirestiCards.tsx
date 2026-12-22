"use client";

import Link from "next/link";
import { type MenuItem } from "@/lib/dashboard-data";
import { IconChevronRight, IconLock, renderMenuSvg } from "./DashboardIcons";

type StatCardProps = {
  label: string;
  value: string;
  note: string;
  tone: MenuItem["tone"];
  index?: number;
  isTextValue?: boolean;
};

const valueColorForTone = (tone: MenuItem["tone"], value: string): string => {
  const num = Number(value);
  if (Number.isNaN(num) || num === 0) return "var(--md-on-surface)";
  if (tone === "danger") return "var(--md-error)";
  if (tone === "warning") return "var(--md-warning)";
  if (tone === "success") return "var(--md-success)";
  if (tone === "primary") return "var(--md-primary)";
  return "var(--md-on-surface)";
};

/* ── KPI Stat Card (Quiet Institutional Surface) ── */
export function StatCard({ label, value, note, tone, isTextValue = false }: StatCardProps) {
  return (
    <div
      className="dashboard-stat-card"
      style={{
        background: "var(--md-surface-1)",
        border: "1px solid var(--md-outline-variant)",
        borderRadius: 12,
        padding: "16px 18px",
        color: "var(--md-on-surface)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 6,
        minWidth: 0,
      }}
    >
      <p
        style={{
          fontSize: 12.5,
          fontWeight: 500,
          color: "var(--md-on-surface-variant)",
          margin: 0,
          lineHeight: 1.35,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </p>

      <p
        style={{
          fontSize: isTextValue ? 17 : 26,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: "-0.02em",
          fontVariantNumeric: "tabular-nums",
          color: isTextValue ? "var(--md-on-surface)" : valueColorForTone(tone, value),
          margin: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
        title={value}
      >
        {value}
      </p>

      <p
        style={{
          fontSize: 11.5,
          fontWeight: 400,
          color: "var(--md-on-surface-variant)",
          opacity: 0.85,
          margin: 0,
          lineHeight: 1.35,
        }}
      >
        {note}
      </p>
    </div>
  );
}

/* ── Module Menu Card (Clean Link Tile — No Redundant Footer CTA) ── */
export function MenuCard({ item, disabled = true }: { item: MenuItem; disabled?: boolean; index?: number }) {
  const cardContent = (
    <div
      className="dashboard-menu-card"
      style={{
        background: "var(--md-surface-1)",
        border: "1px solid var(--md-outline-variant)",
        borderRadius: 12,
        padding: "16px 18px",
        height: "100%",
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        opacity: disabled ? 0.55 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 9,
          background: "var(--md-primary-container)",
          color: "var(--md-on-primary-container)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        {renderMenuSvg(item.label, 17)}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <h3
            style={{
              fontWeight: 600,
              fontSize: 14,
              color: "var(--md-on-surface)",
              lineHeight: 1.3,
              margin: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {item.label}
          </h3>
          {disabled ? (
            <span style={{ color: "var(--md-on-surface-variant)", display: "flex", flexShrink: 0 }}>
              <IconLock size={13} />
            </span>
          ) : (
            <span style={{ color: "var(--md-on-surface-variant)", opacity: 0.65, display: "flex", flexShrink: 0 }}>
              <IconChevronRight size={14} />
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: 12.5,
            color: "var(--md-on-surface-variant)",
            lineHeight: 1.45,
            margin: "4px 0 0 0",
          }}
        >
          {item.description}
        </p>
      </div>
    </div>
  );

  if (disabled) return cardContent;

  return (
    <Link href={item.href} style={{ display: "block", height: "100%", textDecoration: "none" }}>
      {cardContent}
    </Link>
  );
}

/* ── Section Heading ── */
export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <h2
        style={{
          fontWeight: 600,
          fontSize: 14.5,
          color: "var(--md-on-surface)",
          letterSpacing: "-0.01em",
          margin: 0,
        }}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          style={{
            fontSize: 12.5,
            color: "var(--md-on-surface-variant)",
            fontWeight: 400,
            margin: "2px 0 0 0",
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
