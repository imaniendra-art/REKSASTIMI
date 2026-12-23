"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PageHero } from "@/components/dashboard/UIComponents";

type MonitoringRow = {
  id: string;
  studentName: string;
  username: string;
  registrationNumber: string;
  klasterId: string;
  klasterName: string;
  status: string;
  attemptCount: number;
  certificateNumber: string | null;
  certificateVerifyToken: string | null;
  submittedAt: string | null;
  avgRawScore: number | null;
  avgFinalScore: number | null;
  hasAdjustment: boolean;
  matkulResults: {
    matkulId: string;
    matkulName: string;
    rawScore: number;
    adjustedScore: number;
    finalScore: number;
    finalGrade: string;
    adjustmentApplied: number;
    gradingPolicySnapshot: string;
  }[];
  attemptHistory: {
    attemptNumber: number;
    submittedAt: string;
    overallRawScore: number;
    overallFinalScore: number;
    passed: boolean;
    matkulResults: {
      matkulId: string;
      matkulName: string;
      rawScore: number;
      finalScore: number;
      finalGrade: string;
      adjustmentApplied: number;
      gradingPolicySnapshot: string;
    }[];
  }[];
};

type MonitoringSummary = {
  total: number;
  completed: number;
  needsRetake: number;
  adjustedCount: number;
  pureAttempt1Count: number;
};

export function LmsMonitoringClient({ basePath = "/dashboard/admin/lms" }: { basePath?: string }) {
  const [q, setQ] = useState("");
  const [klasterId, setKlasterId] = useState("");
  const [status, setStatus] = useState("");
  const [adjustedOnly, setAdjustedOnly] = useState(false);
  const [selectedRow, setSelectedRow] = useState<MonitoringRow | null>(null);

  const { data: klastersRes } = useQuery({
    queryKey: ["assessment_klasters"],
    queryFn: async () => {
      const res = await fetch("/api/admin/asesmen");
      if (!res.ok) throw new Error("Gagal memuat klaster");
      return res.json() as Promise<{ data: { id: string; namaKlaster: string }[] }>;
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["lms_monitoring", q, klasterId, status, adjustedOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (klasterId) params.set("klasterId", klasterId);
      if (status) params.set("status", status);
      if (adjustedOnly) params.set("adjustedOnly", "1");
      const res = await fetch(`/api/admin/asesmen/monitoring?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal memuat monitoring LMS");
      return res.json() as Promise<{ data: MonitoringRow[]; summary: MonitoringSummary }>;
    },
  });

  const rows = data?.data || [];
  const summary = data?.summary || {
    total: 0,
    completed: 0,
    needsRetake: 0,
    adjustedCount: 0,
    pureAttempt1Count: 0,
  };

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Monitoring & Audit Skor LMS"
        subtitle="Pantau progres, nilai mentah vs nilai akhir, dan riwayat percobaan 1 & 2 (khusus internal admin/akademik)."
        rightContent={
          <Link href={basePath} className="reksa-btn reksa-btn-secondary">
            ← Kembali ke Modul LMS
          </Link>
        }
      />

      {/* Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 14,
          marginBottom: 18,
        }}
      >
        {[
          { label: "Total Data", value: summary.total, color: "var(--md-on-surface)" },
          { label: "Lulus Murni (P1)", value: summary.pureAttempt1Count, color: "var(--md-success)" },
          { label: "Perlu Ulang (P2)", value: summary.needsRetake, color: "var(--md-warning)" },
          { label: "Ada Penyesuaian", value: summary.adjustedCount, color: "var(--md-error)" },
          { label: "Sertifikat Terbit", value: summary.completed, color: "var(--md-primary)" },
        ].map((card) => (
          <div key={card.label} className="md-card" style={{ padding: "14px 18px", borderRadius: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--md-on-surface-variant)" }}>
              {card.label}
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: card.color, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="md-card" style={{ padding: 16, borderRadius: 14, marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama, username, no. reg, sertifikat..."
          className="reksa-input"
          style={{ flex: 1, minWidth: 220 }}
        />
        <select value={klasterId} onChange={(e) => setKlasterId(e.target.value)} className="reksa-input" style={{ width: 220 }}>
          <option value="">Semua Klaster</option>
          {(klastersRes?.data || []).map((k) => (
            <option key={k.id} value={k.id}>{k.namaKlaster}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="reksa-input" style={{ width: 170 }}>
          <option value="">Semua Status</option>
          <option value="Completed">Selesai</option>
          <option value="NeedsRetake">Perlu Ulang</option>
          <option value="Draft">Draft / Belajar</option>
        </select>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface)", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={adjustedOnly}
            onChange={(e) => setAdjustedOnly(e.target.checked)}
          />
          Hanya P2 / Penyesuaian
        </label>
      </div>

      {/* Table */}
      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 880 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Mahasiswa", "Klaster", "Status / Percobaan", "Rata-rata Nilai (Mentah → Akhir)", "No. Sertifikat", "Detail"].map((h) => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: h === "Detail" ? "right" : "left", fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--md-on-surface-variant)" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>Memuat data monitoring...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>Belum ada data percobaan asesmen.</td></tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                    <td style={{ padding: "12px 16px" }}>
                      <strong style={{ display: "block", fontSize: 13.5, color: "var(--md-on-surface)" }}>{row.studentName}</strong>
                      <span style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)" }}>{row.registrationNumber} · {row.username}</span>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--md-on-surface)" }}>{row.klasterName}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: row.status === "Completed"
                            ? row.hasAdjustment ? "var(--md-warning-container)" : "var(--md-success-container)"
                            : row.status === "NeedsRetake" ? "var(--md-error-container)" : "var(--md-surface-2)",
                          color: row.status === "Completed"
                            ? row.hasAdjustment ? "var(--md-warning)" : "var(--md-success)"
                            : row.status === "NeedsRetake" ? "var(--md-error)" : "var(--md-on-surface-variant)",
                        }}
                      >
                        {row.status === "Completed"
                          ? row.hasAdjustment
                            ? `Lulus P${row.attemptCount} (Penyesuaian)`
                            : `Lulus P${row.attemptCount} (Murni)`
                          : row.status === "NeedsRetake"
                            ? "Perlu Ulang (P1 < KKM)"
                            : "Sedang Belajar"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
                      {row.avgRawScore === null ? (
                        <span style={{ color: "var(--md-on-surface-variant)" }}>-</span>
                      ) : row.hasAdjustment ? (
                        <span>
                          <strong style={{ color: "var(--md-error)" }}>{row.avgRawScore}</strong>
                          {" → "}
                          <strong style={{ color: "var(--md-primary)" }}>{row.avgFinalScore}</strong>
                          <span style={{ fontSize: 11.5, color: "var(--md-warning)", marginLeft: 6, fontWeight: 700 }}>
                            (+{(row.avgFinalScore || 0) - row.avgRawScore})
                          </span>
                        </span>
                      ) : (
                        <strong style={{ color: "var(--md-success)" }}>{row.avgFinalScore} (Murni)</strong>
                      )}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 12, fontFamily: "monospace", color: "var(--md-on-surface)" }}>
                      {row.certificateNumber || "-"}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => setSelectedRow(row)}
                        className="reksa-btn reksa-btn-secondary"
                        style={{ minHeight: 30, padding: "0 12px", fontSize: 11.5 }}
                      >
                        Rincian
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Audit */}
      {selectedRow && (
        <div
          onClick={() => setSelectedRow(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(4, 15, 34, 0.56)",
            backdropFilter: "blur(4px)",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              padding: 22,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--md-on-surface)" }}>{selectedRow.studentName}</h3>
                <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                  {selectedRow.klasterName} · {selectedRow.certificateNumber || "Belum terbit sertifikat"}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedRow(null)} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 32, fontSize: 12 }}>
                Tutup
              </button>
            </div>

            <div style={{ marginBottom: 18 }}>
              <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>Hasil Akhir per Mata Kuliah</h4>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                    <th style={{ padding: "8px 10px", textAlign: "left" }}>Mata Kuliah</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Skor Mentah</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Skor Akhir</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Selisih</th>
                    <th style={{ padding: "8px 10px", textAlign: "center" }}>Grade</th>
                    <th style={{ padding: "8px 10px", textAlign: "left" }}>Kebijakan</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRow.matkulResults.map((r) => (
                    <tr key={r.matkulId} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: "8px 10px" }}>{r.matkulName}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: r.adjustmentApplied > 0 ? "var(--md-error)" : "inherit", fontWeight: 600 }}>{r.rawScore}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 700, color: "var(--md-primary)" }}>{r.finalScore}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: r.adjustmentApplied > 0 ? "var(--md-warning)" : "var(--md-on-surface-variant)" }}>
                        {r.adjustmentApplied > 0 ? `+${r.adjustmentApplied}` : "0"}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 700 }}>{r.finalGrade}</td>
                      <td style={{ padding: "8px 10px", fontSize: 11 }}>{r.gradingPolicySnapshot}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedRow.attemptHistory.length > 0 && (
              <div>
                <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>Riwayat Percobaan</h4>
                <div style={{ display: "grid", gap: 10 }}>
                  {selectedRow.attemptHistory.map((h) => (
                    <div key={h.attemptNumber} style={{ padding: 12, borderRadius: 10, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}>
                        <span>Percobaan {h.attemptNumber}</span>
                        <span>
                          Mentah: {h.overallRawScore} · Akhir: {h.overallFinalScore} ({h.passed ? "Lulus" : "Ulang"})
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 2 }}>
                        {new Date(h.submittedAt).toLocaleString("id-ID")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
