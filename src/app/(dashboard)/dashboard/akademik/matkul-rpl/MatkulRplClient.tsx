"use client";

import { useState } from "react";
import Link from "next/link";

type MatkulRpl = {
  id: string;
  kode: string;
  namaMatkul: string;
  sks: number;
  semester: number;
  cpmkCount: number;
};

export default function MatkulRplClient({ initialData }: { initialData: MatkulRpl[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSemester, setFilterSemester] = useState<number | null>(null);

  const filtered = initialData.filter((m) => {
    const matchSearch =
      !searchQuery ||
      m.namaMatkul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.kode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSemester = filterSemester === null || m.semester === filterSemester;
    return matchSearch && matchSemester;
  });

  const semesters = [1, 2, 3, 4, 5, 6, 7, 8];

  return (
    <div>
      <div
        className="md-card"
        style={{
          marginBottom: 14,
          padding: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 420 }}>
          <svg
            width={15}
            height={15}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--md-on-surface-variant)",
              pointerEvents: "none",
            }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Cari kode atau nama matkul RPL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              height: 38,
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 10,
              padding: "0 12px 0 36px",
              fontSize: 13,
              fontWeight: 500,
              color: "var(--md-on-surface)",
              outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button type="button" onClick={() => setFilterSemester(null)} style={filterButtonStyle(filterSemester === null)}>
            Semua
          </button>
          {semesters.map((s) => (
            <button key={s} type="button" onClick={() => setFilterSemester(s)} style={filterButtonStyle(filterSemester === s)}>
              S{s}
            </button>
          ))}
        </div>
      </div>

      <div className="md-card" style={{ overflow: "hidden", padding: 0 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "var(--md-surface-2)",
                  borderBottom: "1px solid var(--md-outline-variant)",
                }}
              >
                {["No", "SMT", "Kode", "Mata Kuliah", "SKS", "CPMK", "Aksi"].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 14px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--md-on-surface-variant)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      textAlign: [0, 1, 4, 5, 6].includes(i) ? "center" : "left",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "32px 16px", textAlign: "center" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        margin: "0 auto 10px",
                        borderRadius: 12,
                        background: "var(--md-primary-container)",
                        color: "var(--md-primary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      RPL
                    </div>
                    <p style={{ fontSize: 14, color: "var(--md-on-surface)", fontWeight: 700, margin: "0 0 4px 0" }}>
                      {searchQuery || filterSemester ? "Mata kuliah RPL tidak ditemukan." : "Daftar RPL masih kosong."}
                    </p>
                    <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", margin: 0 }}>
                      Aktifkan status RPL melalui menu Master Kurikulum.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: idx === filtered.length - 1 ? "none" : "1px solid var(--md-outline-variant)",
                    }}
                  >
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={{ color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {idx + 1}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={smtBadgeStyle}>S{m.semester}</span>
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 700, color: "var(--md-primary)", fontSize: 12.5 }}>
                        {m.kode}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", lineHeight: 1.4 }}>
                        {m.namaMatkul}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 2 }}>
                        Terbuka untuk jalur RPL
                      </div>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={sksBadgeStyle}>{m.sks} SKS</span>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      {m.cpmkCount > 0 ? (
                        <span style={cpmkReadyStyle}>{m.cpmkCount} Item</span>
                      ) : (
                        <span style={cpmkEmptyStyle}>Kosong</span>
                      )}
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <Link
                        href={`/dashboard/akademik/matkul/${m.id}`}
                        className="reksa-btn reksa-btn-primary"
                        style={{ height: 30, minHeight: 30, padding: "0 12px", fontSize: 12, textDecoration: "none" }}
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 4px", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
          Menampilkan {filtered.length} dari {initialData.length} mata kuliah RPL
        </span>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
          Total SKS tampil: {filtered.reduce((acc, m) => acc + m.sks, 0)} SKS
        </span>
      </div>
    </div>
  );
}

const smtBadgeStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface-variant)",
  padding: "3px 9px",
  fontSize: 11.5,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const sksBadgeStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const cpmkReadyStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-primary-container)",
  color: "var(--md-primary)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const cpmkEmptyStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px dashed var(--md-outline-variant)",
  color: "var(--md-on-surface-variant)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 600,
};

function filterButtonStyle(active: boolean): React.CSSProperties {
  return {
    borderRadius: 8,
    height: 32,
    border: active ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
    background: active ? "var(--md-primary)" : "var(--md-surface-1)",
    color: active ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
    padding: "0 11px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    fontVariantNumeric: "tabular-nums",
  };
}
