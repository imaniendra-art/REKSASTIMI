"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { IconCalendar, IconSearch, IconUserCheck } from "@/components/dashboard/DashboardIcons";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

type DashboardData = {
  plottingId: string;
  mahasiswaId: string;
  mahasiswaNama: string;
  username: string;
  klasterId: string;
  klasterName: string;
  statusPlotting: string;
  f03Status: string;
  evaluationProgress: string;
  statusKonfirmasi: "Belum Dikonfirmasi" | "Dikonfirmasi" | "Dikembalikan";
  catatanAdmin: string | null;
  confirmedAt: string | null;
  totalMatkul: number;
  totalSudahDinilai: number;
  totalBelumDinilai: number;
  revisionCount?: number;
  assignedAt: string;
  certificateNumber: string | null;
};

type DashboardResponse = {
  data?: DashboardData[];
  activePeriod?: string;
  filters?: { klasters?: { id: string; nama: string }[] };
  summary?: {
    total: number;
    menunggu: number;
    sebagian: number;
    perluRevisi: number;
    selesai: number;
    dikonfirmasi: number;
  };
};

const getProgressBadge = (status: string): React.CSSProperties => {
  if (status === "Selesai Dinilai") {
    return {
      background: "var(--md-success-container)",
      color: "var(--md-success)",
      border: "1px solid color-mix(in srgb, var(--md-success) 28%, transparent)",
    };
  }
  if (status === "Sebagian Dinilai") {
    return {
      background: "var(--md-warning-container)",
      color: "var(--md-warning)",
      border: "1px solid color-mix(in srgb, var(--md-warning) 28%, transparent)",
    };
  }
  return {
    background: "var(--md-surface-2)",
    color: "var(--md-on-surface-variant)",
    border: "1px solid var(--md-outline-variant)",
  };
};

const getKonfirmasiBadge = (status: string): React.CSSProperties => {
  if (status === "Dikonfirmasi") {
    return {
      background: "var(--md-success-container)",
      color: "var(--md-success)",
      border: "1px solid color-mix(in srgb, var(--md-success) 28%, transparent)",
    };
  }
  if (status === "Dikembalikan") {
    return {
      background: "var(--md-error-container)",
      color: "var(--md-error)",
      border: "1px solid color-mix(in srgb, var(--md-error) 28%, transparent)",
    };
  }
  return {
    background: "var(--md-surface-2)",
    color: "var(--md-on-surface-variant)",
    border: "1px solid var(--md-outline-variant)",
  };
};

const getF03Badge = (status: string): React.CSSProperties => {
  if (status === "Lengkap") {
    return {
      background: "var(--md-success-container)",
      color: "var(--md-success)",
      border: "1px solid color-mix(in srgb, var(--md-success) 28%, transparent)",
    };
  }
  if (status === "Sebagian") {
    return {
      background: "var(--md-warning-container)",
      color: "var(--md-warning)",
      border: "1px solid color-mix(in srgb, var(--md-warning) 28%, transparent)",
    };
  }
  return {
    background: "var(--md-surface-2)",
    color: "var(--md-on-surface-variant)",
    border: "1px solid var(--md-outline-variant)",
  };
};

export default function PenilaiDashboardPage() {
  const [search, setSearch] = useState("");
  const [klasterFilter, setKlasterFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [konfirmasiFilter, setKonfirmasiFilter] = useState("Semua");
  const debouncedSearch = useDebouncedValue(search, 300);

  const {
    data: response,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["penilai_dashboard", klasterFilter, statusFilter, konfirmasiFilter, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (klasterFilter) params.append("klasterId", klasterFilter);
      if (statusFilter !== "Semua") params.append("status", statusFilter);
      if (konfirmasiFilter !== "Semua") params.append("statusKonfirmasi", konfirmasiFilter);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await fetch(`/api/penilai/dashboard?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data penugasan");
      return res.json() as Promise<DashboardResponse>;
    },
    placeholderData: (prev) => prev,
  });

  const dataList = response?.data || [];
  const activePeriod = response?.activePeriod || "";
  const klasterOptions = response?.filters?.klasters || [];
  const summary = response?.summary || {
    total: 0,
    menunggu: 0,
    sebagian: 0,
    perluRevisi: 0,
    selesai: 0,
    dikonfirmasi: 0,
  };
  const error = queryError instanceof Error ? queryError.message : "";

  const hasActiveFilter = Boolean(
    search || klasterFilter || statusFilter !== "Semua" || konfirmasiFilter !== "Semua"
  );

  const resetFilters = () => {
    setSearch("");
    setKlasterFilter("");
    setStatusFilter("Semua");
    setKonfirmasiFilter("Semua");
  };

  const kpis = [
    {
      label: "Total Penugasan",
      value: summary.total,
      dot: "var(--md-primary)",
      active: statusFilter === "Semua" && konfirmasiFilter === "Semua",
      onClick: () => {
        setStatusFilter("Semua");
        setKonfirmasiFilter("Semua");
      },
    },
    {
      label: "Menunggu",
      value: summary.menunggu,
      dot: "var(--md-outline)",
      active: statusFilter === "Menunggu Penilaian",
      onClick: () => {
        setKonfirmasiFilter("Semua");
        setStatusFilter(statusFilter === "Menunggu Penilaian" ? "Semua" : "Menunggu Penilaian");
      },
    },
    {
      label: "Sebagian",
      value: summary.sebagian,
      dot: "var(--md-warning)",
      active: statusFilter === "Sebagian Dinilai",
      onClick: () => {
        setKonfirmasiFilter("Semua");
        setStatusFilter(statusFilter === "Sebagian Dinilai" ? "Semua" : "Sebagian Dinilai");
      },
    },
    {
      label: "Perlu Revisi",
      value: summary.perluRevisi,
      dot: "var(--md-error)",
      active: konfirmasiFilter === "Dikembalikan",
      onClick: () => {
        setStatusFilter("Semua");
        setKonfirmasiFilter(konfirmasiFilter === "Dikembalikan" ? "Semua" : "Dikembalikan");
      },
    },
    {
      label: "Selesai",
      value: summary.selesai,
      dot: "var(--md-success)",
      active: statusFilter === "Selesai Dinilai",
      onClick: () => {
        setKonfirmasiFilter("Semua");
        setStatusFilter(statusFilter === "Selesai Dinilai" ? "Semua" : "Selesai Dinilai");
      },
    },
  ];

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Daftar Penugasan F03"
        subtitle="Daftar mahasiswa yang ditugaskan kepada Anda untuk evaluasi portofolio F03 sesuai klaster keahlian."
        tone="primary"
        badgeText={activePeriod || undefined}
        rightContent={
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.24)",
                padding: "7px 12px",
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <IconCalendar size={14} />
              <span>{activePeriod || "Memuat periode..."}</span>
            </div>
            <Link
              href="/dashboard/penilai/biodata"
              className="reksa-btn reksa-btn-secondary"
              style={{ minHeight: 34, padding: "0 14px", fontSize: 12.5, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <IconUserCheck size={14} />
              <span>Biodata Penilai</span>
            </Link>
          </div>
        }
      />

      {error && <AlertNotice tone="error" title="Gagal Memuat Data" message={error} />}

      {summary.perluRevisi > 0 && konfirmasiFilter !== "Dikembalikan" && (
        <AlertNotice
          tone="warning"
          title="Terdapat Penilaian yang Dikembalikan Admin"
          message={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Ada <strong>{summary.perluRevisi} klaster</strong> yang memerlukan revisi penilaian sesuai catatan admin.
              </span>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("Semua");
                  setKonfirmasiFilter("Dikembalikan");
                }}
                className="reksa-btn reksa-btn-primary"
                style={{ minHeight: 34, padding: "0 14px", fontSize: 12, whiteSpace: "nowrap" }}
              >
                Lihat Perlu Revisi
              </button>
            </div>
          }
        />
      )}

      {/* Clickable Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5" style={{ marginBottom: 20 }}>
        {kpis.map((k) => (
          <button
            type="button"
            key={k.label}
            onClick={k.onClick}
            className="md-card"
            style={{
              padding: "14px 16px",
              borderRadius: 14,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              textAlign: "left",
              cursor: "pointer",
              border: k.active && k.label !== "Total Penugasan" ? "1.5px solid var(--md-primary)" : undefined,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, width: "100%" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>{k.label}</span>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: k.dot }} />
            </div>
            <span style={{ fontSize: 24, fontWeight: 800, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              {k.value}
            </span>
          </button>
        ))}
      </div>

      {/* Filter Toolbar + Table */}
      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        <div
          className="flex flex-col lg:flex-row lg:items-center gap-2"
          style={{
            padding: 12,
            borderBottom: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-2)",
          }}
        >
          <div style={{ position: "relative", flex: "1.4 1 200px", minWidth: 0 }}>
            <span
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--md-on-surface-variant)",
                display: "flex",
                pointerEvents: "none",
              }}
            >
              <IconSearch size={15} />
            </span>
            <input
              type="text"
              placeholder="Cari mahasiswa, NIM, klaster..."
              className="reksa-input"
              style={{ paddingLeft: 34, width: "100%", fontSize: 12.5 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="reksa-input"
            style={{ flex: "1 1 160px", minWidth: 0, fontSize: 12.5 }}
            value={klasterFilter}
            onChange={(e) => setKlasterFilter(e.target.value)}
          >
            <option value="">Semua Klaster</option>
            {klasterOptions.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>

          <select
            className="reksa-input"
            style={{ flex: "1 1 155px", minWidth: 0, fontSize: 12.5 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Semua">Semua Status Penilaian</option>
            <option value="Menunggu Penilaian">Menunggu Penilaian</option>
            <option value="Sebagian Dinilai">Sebagian Dinilai</option>
            <option value="Selesai Dinilai">Selesai Dinilai</option>
          </select>

          <select
            className="reksa-input"
            style={{ flex: "1 1 160px", minWidth: 0, fontSize: 12.5 }}
            value={konfirmasiFilter}
            onChange={(e) => setKonfirmasiFilter(e.target.value)}
          >
            <option value="Semua">Semua Konfirmasi</option>
            <option value="Belum Dikonfirmasi">Belum Dikonfirmasi</option>
            <option value="Dikembalikan">Dikembalikan (Revisi)</option>
            <option value="Dikonfirmasi">Dikonfirmasi</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="reksa-btn reksa-btn-secondary"
              style={{ minHeight: 38, padding: "0 12px", fontSize: 12, whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Reset
            </button>
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 940, textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "var(--md-surface-1)",
                  borderBottom: "1px solid var(--md-outline-variant)",
                  fontSize: 11.5,
                  textTransform: "uppercase",
                  color: "var(--md-on-surface-variant)",
                  letterSpacing: "0.03em",
                }}
              >
                <th style={{ padding: "12px 16px" }}>Mahasiswa</th>
                <th style={{ padding: "12px 16px" }}>Klaster</th>
                <th style={{ padding: "12px 16px" }}>Status F03</th>
                <th style={{ padding: "12px 16px" }}>Progress Penilaian</th>
                <th style={{ padding: "12px 16px" }}>Konfirmasi Admin</th>
                <th style={{ padding: "12px 16px" }}>Tgl Plotting</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && dataList.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data penugasan...
                  </td>
                </tr>
              ) : dataList.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    {hasActiveFilter
                      ? "Tidak ada penugasan yang sesuai filter."
                      : "Belum ada tugas plotting untuk Anda saat ini."}
                  </td>
                </tr>
              ) : (
                dataList.map((item) => {
                  const isRevisi = item.statusKonfirmasi === "Dikembalikan";
                  const isLocked = item.statusKonfirmasi === "Dikonfirmasi";
                  return (
                    <tr
                      key={item.plottingId}
                      style={{
                        borderBottom: "1px solid var(--md-outline-variant)",
                        background: isRevisi ? "color-mix(in srgb, var(--md-error-container) 30%, transparent)" : undefined,
                      }}
                    >
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--md-on-surface)" }}>
                          {item.mahasiswaNama}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: 600, color: "var(--md-on-surface)" }}>
                        {item.klasterName}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                          <span
                            style={{
                              ...getF03Badge(item.f03Status),
                              display: "inline-block",
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.f03Status}
                          </span>
                          {(item.revisionCount ?? 0) > 0 && (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "2px 7px",
                                borderRadius: 6,
                                fontSize: 10.5,
                                fontWeight: 700,
                                background: "var(--md-warning-container)",
                                color: "var(--md-warning)",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Perbaikan ({item.revisionCount})
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span
                            style={{
                              ...getProgressBadge(item.evaluationProgress),
                              display: "inline-block",
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.evaluationProgress}
                          </span>
                          <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                            ({item.totalSudahDinilai}/{item.totalMatkul})
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                          <span
                            style={{
                              ...getKonfirmasiBadge(item.statusKonfirmasi),
                              display: "inline-block",
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.statusKonfirmasi}
                          </span>
                          {isRevisi && item.catatanAdmin && (
                            <span
                              title={item.catatanAdmin}
                              style={{
                                fontSize: 11,
                                color: "var(--md-error)",
                                maxWidth: 210,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {item.catatanAdmin}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 12.5, color: "var(--md-on-surface-variant)", whiteSpace: "nowrap" }}>
                        {new Date(item.assignedAt).toLocaleDateString("id-ID")}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <Link
                          href={`/dashboard/penilai/f03/${item.plottingId}`}
                          className={`reksa-btn ${isLocked ? "reksa-btn-secondary" : isRevisi ? "reksa-btn-danger" : "reksa-btn-primary"}`}
                          style={{ minHeight: 34, padding: "0 14px", fontSize: 12.5, textDecoration: "none", display: "inline-flex", alignItems: "center" }}
                        >
                          {isLocked ? "Lihat Nilai" : isRevisi ? "Revisi Nilai" : "Nilai F03"}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
